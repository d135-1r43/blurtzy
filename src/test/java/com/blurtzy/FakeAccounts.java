package com.blurtzy;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import com.blurtzy.account.KeycloakAccounts;

import io.quarkus.test.Mock;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.WebApplicationException;

/** Tests run without a Keycloak. */
@Mock
@ApplicationScoped
public class FakeAccounts extends KeycloakAccounts {

    private final List<String> deleted = new CopyOnWriteArrayList<>();
    private volatile boolean broken;

    @Override
    public void delete(String id) {
        if (broken) {
            throw new WebApplicationException(502);
        }
        deleted.add(id);
    }

    public void reset(boolean broken) {
        this.broken = broken;
        deleted.clear();
    }

    public List<String> deleted() {
        return deleted;
    }
}
