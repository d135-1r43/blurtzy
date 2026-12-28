-- Dev mode only: a data processing agreement for the account "dev". To see the form instead, delete the row or register.
insert into agreement (id, owner, version, party, address, name, position, email, signed_at)
values ('a0000000-0000-4000-8000-000000000003', '40744fa8-61fe-4aed-84e3-9c43adf39b60', '1.1', 'Beispiel-Gymnasium Musterstadt',
        E'Schulstr. 1\n12345 Musterstadt', 'Kim Beispiel', 'Schulleitung', 'datenschutz@example.test', now() - interval '3 days')
on conflict do nothing;
