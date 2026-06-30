package com.semansac.app.service;   // ← ajusta el paquete

import com.semansac.app.model.GerenciasSemansac;
import com.semansac.app.repository.GerenciasSemansacRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class GerenciasSemansacService {

    private final GerenciasSemansacRepository repo;

    public GerenciasSemansacService(GerenciasSemansacRepository repo) {
        this.repo = repo;
    }

    public List<GerenciasSemansac> findAll() {
        return repo.findAllByOrderByCodigoGerenciaAsc();
    }

    public Optional<GerenciasSemansac> findById(Integer id) {
        return repo.findById(id);
    }

    public GerenciasSemansac save(GerenciasSemansac gerencia) {
        return repo.save(gerencia);
    }

    public GerenciasSemansac update(Integer id, GerenciasSemansac detalles) {
        GerenciasSemansac g = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gerencia no encontrada: " + id));

        if (repo.existsByCodigoGerenciaAndIdNot(detalles.getCodigoGerencia(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe una gerencia con código: " + detalles.getCodigoGerencia());
        }

        g.setCodigoGerencia(detalles.getCodigoGerencia());
        g.setNombreGerencia(detalles.getNombreGerencia());
        g.setDescripcion(detalles.getDescripcion());
        g.setResponsable(detalles.getResponsable());
        g.setEmailContacto(detalles.getEmailContacto());
        g.setActivo(detalles.getActivo());
        return repo.save(g);
    }

    public void delete(Integer id) {
        if (!repo.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Gerencia no encontrada: " + id);
        }
        repo.deleteById(id);
    }
}
