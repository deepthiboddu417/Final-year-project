package com.project.defectprediction.repository;

import com.project.defectprediction.model.ScanDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ScanDetailRepository extends JpaRepository<ScanDetail, Long> {
    List<ScanDetail> findByScanId(Long scanId);
}
