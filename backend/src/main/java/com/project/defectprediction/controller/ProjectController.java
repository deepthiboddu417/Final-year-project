package com.project.defectprediction.controller;

import com.project.defectprediction.dto.ProjectRequest;
import com.project.defectprediction.model.AuditLog;
import com.project.defectprediction.model.Project;
import com.project.defectprediction.model.User;
import com.project.defectprediction.repository.AuditLogRepository;
import com.project.defectprediction.repository.ProjectRepository;
import com.project.defectprediction.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    private User getAuthenticatedUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow();
    }

    @GetMapping
    public ResponseEntity<List<Project>> getAllProjects() {
        User user = getAuthenticatedUser();
        List<Project> projects = projectRepository.findByUserId(user.getId());
        return ResponseEntity.ok(projects);
    }

    @PostMapping
    public ResponseEntity<?> createProject(@RequestBody ProjectRequest projectRequest) {
        User user = getAuthenticatedUser();

        Project project = Project.builder()
                .name(projectRequest.getName())
                .description(projectRequest.getDescription())
                .user(user)
                .build();

        Project savedProject = projectRepository.save(project);

        auditLogRepository.save(AuditLog.builder()
                .username(user.getUsername())
                .action("PROJECT_CREATION")
                .details("Created project: " + savedProject.getName() + " (ID: " + savedProject.getId() + ")")
                .timestamp(LocalDateTime.now())
                .build());

        return ResponseEntity.ok(savedProject);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Project> getProjectById(@PathVariable Long id) {
        User user = getAuthenticatedUser();
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        // Ensure user owns project (or is auditor/admin)
        if (!project.getUser().getId().equals(user.getId()) && !user.getRole().name().equals("ROLE_ADMIN") && !user.getRole().name().equals("ROLE_AUDITOR")) {
            return ResponseEntity.status(403).build();
        }

        return ResponseEntity.ok(project);
    }
}
