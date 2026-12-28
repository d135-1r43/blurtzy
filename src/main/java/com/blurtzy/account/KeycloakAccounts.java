package com.blurtzy.account;

import org.keycloak.admin.client.Keycloak;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

/** The accounts themselves live in Keycloak. The client "blurtzy" may manage them, see deploy/enable-account-deletion.sh. */
@ApplicationScoped
public class KeycloakAccounts {

    @Inject
    Keycloak keycloak;

    /** Someone who is already gone counts as deleted, so that a second attempt can finish the job. */
    public void delete(String id) {
        try (Response response = keycloak.realm("blurtzy").users().delete(id)) {
            int status = response.getStatus();
            if (status >= 300 && status != 404) {
                throw new WebApplicationException("Keycloak did not delete the account: " + status, Response.Status.BAD_GATEWAY);
            }
        }
    }
}
