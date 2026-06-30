package com.semansac.app.model;   // ← ajusta el paquete a tu proyecto

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "SECCIONES_GERENCIA")
public class SeccionesGerencia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    // Devuelve el objeto gerencia SIN su lista de secciones (evita ciclo JSON)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_gerencia", nullable = false)
    @JsonIgnoreProperties({"secciones", "hibernateLazyInitializer", "handler"})
    private GerenciasSemansac gerencia;

    @Column(name = "codigo_seccion", unique = true, nullable = false, length = 15)
    private String codigoSeccion;

    @Column(name = "nombre_seccion", nullable = false, length = 100)
    private String nombreSeccion;

    @Column(name = "descripcion", length = 255)
    private String descripcion;

    @Column(name = "responsable", length = 150)
    private String responsable;

    @Column(name = "workshop", length = 50)
    private String workshop;

    @Column(name = "capacidad_maxima")
    private Integer capacidadMaxima;

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;

    @CreationTimestamp
    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    private LocalDateTime fechaCreacion;

    @UpdateTimestamp
    @Column(name = "fecha_modificacion", nullable = false)
    private LocalDateTime fechaModificacion;

    // ── Getters & Setters ─────────────────────────────────────

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public GerenciasSemansac getGerencia() { return gerencia; }
    public void setGerencia(GerenciasSemansac gerencia) { this.gerencia = gerencia; }

    public String getCodigoSeccion() { return codigoSeccion; }
    public void setCodigoSeccion(String codigoSeccion) { this.codigoSeccion = codigoSeccion; }

    public String getNombreSeccion() { return nombreSeccion; }
    public void setNombreSeccion(String nombreSeccion) { this.nombreSeccion = nombreSeccion; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getResponsable() { return responsable; }
    public void setResponsable(String responsable) { this.responsable = responsable; }

    public String getWorkshop() { return workshop; }
    public void setWorkshop(String workshop) { this.workshop = workshop; }

    public Integer getCapacidadMaxima() { return capacidadMaxima; }
    public void setCapacidadMaxima(Integer capacidadMaxima) { this.capacidadMaxima = capacidadMaxima; }

    public Boolean getActivo() { return activo; }
    public void setActivo(Boolean activo) { this.activo = activo; }

    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public LocalDateTime getFechaModificacion() { return fechaModificacion; }
}
