package com.blurtzy.account;

import com.blurtzy.agreement.Agreement;
import com.blurtzy.game.GameRegistry;
import com.blurtzy.quiz.Quiz;
import com.blurtzy.result.GameResult;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

/** Removes a person with everything they own. */
@ApplicationScoped
public class AccountDeletion {

    @Inject
    GameRegistry games;

    @Inject
    KeycloakAccounts accounts;

    /** Keycloak comes last: if it refuses, the transaction rolls back and nothing is lost. */
    @Transactional
    public void delete(String owner) {
        games.closeAll(owner);
        Quiz.delete("owner", owner);
        GameResult.delete("owner", owner);
        Agreement.delete("owner", owner);
        accounts.delete(owner);
    }
}
