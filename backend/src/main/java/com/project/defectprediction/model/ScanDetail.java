package com.project.defectprediction.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "scan_details")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScanDetail {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scan_id", nullable = false)
    private Scan scan;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    // Code Metrics
    @Column(nullable = false)
    private Double loc;

    @Column(name = "v_g", nullable = false)
    private Double v_g;

    @Column(name = "ev_g", nullable = false)
    private Double ev_g;

    @Column(name = "iv_g", nullable = false)
    private Double iv_g;

    @Column(name = "halstead_volume", nullable = false)
    private Double halsteadVolume;

    @Column(name = "halstead_difficulty", nullable = false)
    private Double halsteadDifficulty;

    // Predictions
    @Column(name = "defect_probability", nullable = false)
    private Double defectProbability;

    @Column(name = "is_vulnerable", nullable = false)
    private Boolean isVulnerable;

    @Column(name = "risk_level", nullable = false, length = 20)
    private String riskLevel;

    @Column(name = "priority_score", nullable = false)
    private Double priorityScore;
}
