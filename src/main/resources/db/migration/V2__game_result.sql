-- What happened in a played game. It keeps its own copy of the questions, because the quiz may change or be deleted later.
create table game_result (
    id            uuid         not null primary key,
    owner         varchar(255) not null,
    quiz_id       bigint       not null,
    title         varchar(80)  not null,
    started_at    timestamp(6) with time zone not null,
    total         integer      not null,
    asked         integer      not null,
    player_count  integer      not null,
    right_percent integer      not null,
    questions     text         not null,
    participants  text         not null
);

create index game_result_by_owner on game_result (owner, started_at desc);
