package com.project.defectprediction.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "scans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Scan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(name = "scanned_by", nullable = false, length = 50)
    private String scannedBy;

    @Column(name = "scan_date", nullable = false)
    private LocalDateTime scanDate;

    @Column(nullable = false)
    private Double accuracy;

    @Column(name = "selected_features", columnDefinition = "TEXT")
    private String selectedFeatures;

    @Column(name = "defect_count", nullable = false)
    private Integer defectCount;

    @Column(name = "clean_count", nullable = false)
    private Integer cleanCount;

    @Column(name = "total_count", nullable = false)
    private Integer totalCount;

    @PrePersist
    protected void onCreate() {
        this.scanDate = LocalDateTime.now();
    }
}
