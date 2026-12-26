create sequence quiz_seq increment by 50;

create table quiz (
    id         bigint       not null primary key,
    owner      varchar(255) not null,
    version    integer      not null,
    title      varchar(80)  not null,
    questions  text         not null,
    updated_at timestamp(6) with time zone not null
);

create index quiz_by_owner on quiz (owner, updated_at desc);
