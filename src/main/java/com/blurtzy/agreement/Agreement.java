package com.blurtzy.agreement;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.TenantId;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

/** A data processing agreement that someone concluded for their school. It is never changed, only followed by a newer version. */
@Entity
public class Agreement extends PanacheEntityBase {

    @Id
    public UUID id;

    /** The account it covers, see {@link com.blurtzy.quiz.Quiz#owner}. */
    @TenantId
    @Column(nullable = false, updatable = false, length = 255)
    public String owner;

    /** Which text was agreed to, see agreement.ts. */
    @Column(nullable = false, updatable = false, length = 20)
    public String version;

    /** The school or organisation. */
    @Column(nullable = false, updatable = false, length = 200)
    public String party;

    @Column(nullable = false, updatable = false, length = 300)
    public String address;

    /** Who concluded it, in which position. */
    @Column(nullable = false, updatable = false, length = 120)
    public String name;

    @Column(nullable = false, updatable = false, length = 120)
    public String position;

    /** Where notices about breaches and new subprocessors go. */
    @Column(nullable = false, updatable = false, length = 255)
    public String email;

    @Column(nullable = false, updatable = false)
    public Instant signedAt;
}
