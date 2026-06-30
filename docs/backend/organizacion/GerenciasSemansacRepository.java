package com.semansac.app.repository;   // ← ajusta el paquete

import com.semansac.app.model.GerenciasSemansac;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GerenciasSemansacRepository extends JpaRepository<GerenciasSemansac, Integer> {

    List<GerenciasSemansac> findAllByOrderByCodigoGerenciaAsc();

    boolean existsByCodigoGerenciaAndIdNot(String codigoGerencia, Integer id);
}
