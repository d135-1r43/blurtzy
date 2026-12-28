-- Data processing agreements (Art. 28 GDPR) that schools and other organisations concluded through an account.
create table agreement (
    id        uuid         not null primary key,
    owner     varchar(255) not null,
    version   varchar(20)  not null,
    party     varchar(200) not null,
    address   varchar(300) not null,
    name      varchar(120) not null,
    position  varchar(120) not null,
    email     varchar(255) not null,
    signed_at timestamp(6) with time zone not null,
    unique (owner, version)
);
