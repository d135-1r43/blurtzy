package com.blurtzy.result;

import java.time.Instant;
import java.time.ZoneOffset;

import org.jboss.logging.Logger;

import io.quarkus.scheduler.Scheduled;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;

/** Results hold people's names and answers, so they are not kept forever. */
@ApplicationScoped
public class Retention {

    /** The privacy policy (legal.ts) and the list of results promise this too. */
    static final int MONTHS = 12;
    private static final Logger LOG = Logger.getLogger(Retention.class);

    @Inject
    EntityManager db;

    @Scheduled(cron = "0 30 3 * * ?")
    void everyNight() {
        int deleted = deleteOld(Instant.now());
        if (deleted > 0) {
            LOG.infof("Deleted %d results older than %d months", deleted, MONTHS);
        }
    }

    /** Native SQL, because Hibernate would limit the query to one owner. */
    @Transactional
    public int deleteOld(Instant now) {
        return db.createNativeQuery("delete from game_result where started_at < :limit")
                .setParameter("limit", now.atZone(ZoneOffset.UTC).minusMonths(MONTHS).toInstant())
                .executeUpdate();
    }
}
