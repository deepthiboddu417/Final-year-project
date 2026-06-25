package com.project.defectprediction.controller;

import com.project.defectprediction.dto.CodeModuleMetrics;
import com.project.defectprediction.model.*;
import com.project.defectprediction.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/scans")
public class ScanController {

    @Autowired
    private ScanRepository scanRepository;

    @Autowired
    private ScanDetailRepository scanDetailRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Value("${ml.engine.url}")
    private String mlEngineUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    private User getAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow();
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<Scan>> getScansByProject(@PathVariable Long projectId) {
        User user = getAuthenticatedUser();
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        // Auth check
        if (!project.getUser().getId().equals(user.getId()) && !user.getRole().name().equals("ROLE_ADMIN") && !user.getRole().name().equals("ROLE_AUDITOR")) {
            return ResponseEntity.status(403).build();
        }

        List<Scan> scans = scanRepository.findByProjectIdOrderByScanDateDesc(projectId);
        return ResponseEntity.ok(scans);
    }

    @GetMapping("/{scanId}")
    public ResponseEntity<Scan> getScanById(@PathVariable Long scanId) {
        Scan scan = scanRepository.findById(scanId)
                .orElseThrow(() -> new RuntimeException("Scan not found"));
        return ResponseEntity.ok(scan);
    }

    @GetMapping("/detail/{scanId}")
    public ResponseEntity<List<ScanDetail>> getScanDetailsByScan(@PathVariable Long scanId) {
        List<ScanDetail> details = scanDetailRepository.findByScanId(scanId);
        return ResponseEntity.ok(details);
    }

    @PostMapping("/run/{projectId}")
    public ResponseEntity<?> runPredictionScan(@PathVariable Long projectId, @RequestBody List<CodeModuleMetrics> modules) {
        User user = getAuthenticatedUser();
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        if (!project.getUser().getId().equals(user.getId()) && !user.getRole().name().equals("ROLE_ADMIN")) {
            return ResponseEntity.status(403).build();
        }

        if (modules.isEmpty()) {
            return ResponseEntity.badRequest().body("Code module list is empty!");
        }

        // Call python microservice
        String url = mlEngineUrl + "/api/ml/scan";
        Map<String, Object> reqBody = new HashMap<>();
        reqBody.put("modules", modules);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(reqBody, headers);

        try {
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> responseBody = response.getBody();
                
                Map<String, Object> mlMetrics = (Map<String, Object>) responseBody.get("metrics");
                Double accuracy = 0.85; // default fallback
                if (mlMetrics != null && mlMetrics.get("accuracy") != null) {
                    accuracy = Double.parseDouble(mlMetrics.get("accuracy").toString());
                }

                List<String> selectedFeaturesList = (List<String>) responseBody.get("selected_features");
                String selectedFeaturesStr = selectedFeaturesList != null ? String.join(", ", selectedFeaturesList) : "None";

                List<Map<String, Object>> mlResults = (List<Map<String, Object>>) responseBody.get("results");
                int defectCount = 0;
                int cleanCount = 0;
                
                List<ScanDetail> detailsToSave = new ArrayList<>();

                Scan scan = Scan.builder()
                        .project(project)
                        .scannedBy(user.getUsername())
                        .accuracy(accuracy)
                        .selectedFeatures(selectedFeaturesStr)
                        .defectCount(0)
                        .cleanCount(0)
                        .totalCount(mlResults.size())
                        .build();

                // Save scan first to get ID
                Scan savedScan = scanRepository.save(scan);

                for (Map<String, Object> r : mlResults) {
                    boolean isVulnerable = (boolean) r.get("is_vulnerable");
                    if (isVulnerable) {
                        defectCount++;
                    } else {
                        cleanCount++;
                    }

                    ScanDetail detail = ScanDetail.builder()
                            .scan(savedScan)
                            .fileName(r.get("file_name").toString())
                            .loc(Double.parseDouble(r.get("loc").toString()))
                            .v_g(Double.parseDouble(r.get("v_g").toString()))
                            .ev_g(Double.parseDouble(r.get("ev_g").toString()))
                            .iv_g(Double.parseDouble(r.get("iv_g").toString()))
                            .halsteadVolume(Double.parseDouble(r.get("halstead_volume").toString()))
                            .halsteadDifficulty(Double.parseDouble(r.get("halstead_difficulty").toString()))
                            .defectProbability(Double.parseDouble(r.get("defect_probability").toString()))
                            .isVulnerable(isVulnerable)
                            .riskLevel(r.get("risk_level").toString())
                            .priorityScore(Double.parseDouble(r.get("priority_score").toString()))
                            .build();

                    detailsToSave.add(detail);
                }

                scanDetailRepository.saveAll(detailsToSave);

                // Update scan counts
                savedScan.setDefectCount(defectCount);
                savedScan.setCleanCount(cleanCount);
                scanRepository.save(savedScan);

                // Add audit log
                auditLogRepository.save(AuditLog.builder()
                        .username(user.getUsername())
                        .action("RUN_SCAN")
                        .details(String.format("Ran defect prediction scan (ID: %d) on Project: %s. Modules: %d, Vuln: %d, Clean: %d",
                                savedScan.getId(), project.getName(), mlResults.size(), defectCount, cleanCount))
                        .timestamp(LocalDateTime.now())
                        .build());

                Map<String, Object> finalResult = new HashMap<>();
                finalResult.put("scanId", savedScan.getId());
                finalResult.put("accuracy", accuracy);
                finalResult.put("selectedFeatures", selectedFeaturesStr);
                finalResult.put("defectCount", defectCount);
                finalResult.put("cleanCount", cleanCount);
                finalResult.put("totalCount", mlResults.size());
                finalResult.put("details", detailsToSave);

                return ResponseEntity.ok(finalResult);
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error invoking ML engine: " + e.getMessage());
        }

        return ResponseEntity.badRequest().body("Failed to run prediction scan.");
    }

    @PostMapping("/train/{projectId}")
    public ResponseEntity<?> trainModelDataset(@PathVariable Long projectId, @RequestParam("file") MultipartFile file) {
        User user = getAuthenticatedUser();
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        if (!project.getUser().getId().equals(user.getId()) && !user.getRole().name().equals("ROLE_ADMIN")) {
            return ResponseEntity.status(403).build();
        }

        String url = mlEngineUrl + "/api/ml/train";

        try {
            // Forward multipart file to Python engine
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            
            ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            };
            
            body.add("file", fileResource);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(url, requestEntity, Map.class);
            
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                
                auditLogRepository.save(AuditLog.builder()
                        .username(user.getUsername())
                        .action("RETRAIN_MODEL")
                        .details(String.format("Retrained model for Project: %s using dataset: %s", project.getName(), file.getOriginalFilename()))
                        .timestamp(LocalDateTime.now())
                        .build());
                        
                return ResponseEntity.ok(response.getBody());
            }
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error reading uploaded file: " + e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error communicating with ML engine: " + e.getMessage());
        }

        return ResponseEntity.badRequest().body("Failed to retrain model.");
    }
}
