package com.blurtzy.account;

import io.quarkus.hibernate.orm.PersistenceUnitExtension;
import io.quarkus.hibernate.orm.runtime.tenant.TenantResolver;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;

/** Every user is their own tenant, identified by the Keycloak user id (the token's "sub"). */
@PersistenceUnitExtension
@RequestScoped
public class OwnerResolver implements TenantResolver {

    /** Owns nothing: Keycloak ids are never empty. */
    private static final String NOBODY = "";

    @Inject
    SecurityIdentity identity;

    private String actingOwner;

    /** For work that belongs to someone but does not come from their browser. Lasts until the current request context ends. */
    public void actAs(String owner) {
        actingOwner = owner;
    }

    @Override
    public String getDefaultTenantId() {
        return NOBODY;
    }

    @Override
    public String resolveTenantId() {
        if (actingOwner != null) {
            return actingOwner;
        }
        return identity.isAnonymous() ? NOBODY : identity.getPrincipal().getName();
    }
}
