package com.semansac.app.model;   // ← ajusta el paquete a tu proyecto

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "GERENCIAS_SEMANSAC")
public class GerenciasSemansac {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "codigo_gerencia", unique = true, nullable = false, length = 10)
    private String codigoGerencia;

    @Column(name = "nombre_gerencia", nullable = false, length = 100)
    private String nombreGerencia;

    @Column(name = "descripcion", length = 255)
    private String descripcion;

    @Column(name = "responsable", length = 150)
    private String responsable;

    @Column(name = "email_contacto", length = 120)
    private String emailContacto;

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;

    @CreationTimestamp
    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    private LocalDateTime fechaCreacion;

    @UpdateTimestamp
    @Column(name = "fecha_modificacion", nullable = false)
    private LocalDateTime fechaModificacion;

    // Relación bidireccional — se ignora al serializar para evitar ciclos
    @OneToMany(mappedBy = "gerencia", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<SeccionesGerencia> secciones = new ArrayList<>();

    // ── Getters & Setters ─────────────────────────────────────

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public String getCodigoGerencia() { return codigoGerencia; }
    public void setCodigoGerencia(String codigoGerencia) { this.codigoGerencia = codigoGerencia; }

    public String getNombreGerencia() { return nombreGerencia; }
    public void setNombreGerencia(String nombreGerencia) { this.nombreGerencia = nombreGerencia; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getResponsable() { return responsable; }
    public void setResponsable(String responsable) { this.responsable = responsable; }

    public String getEmailContacto() { return emailContacto; }
    public void setEmailContacto(String emailContacto) { this.emailContacto = emailContacto; }

    public Boolean getActivo() { return activo; }
    public void setActivo(Boolean activo) { this.activo = activo; }

    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public LocalDateTime getFechaModificacion() { return fechaModificacion; }

    public List<SeccionesGerencia> getSecciones() { return secciones; }
    public void setSecciones(List<SeccionesGerencia> secciones) { this.secciones = secciones; }
}
