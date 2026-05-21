package org.cts.authservice.modules.branch.repository;

import org.cts.authservice.modules.branch.entity.Branch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BranchRepository extends JpaRepository<Branch, Long> {
    Optional<Branch> findByCode(String code);
    boolean existsByCode(String code);
    List<Branch> findByIsActiveTrue();
    List<Branch> findByCity(String city);
}

