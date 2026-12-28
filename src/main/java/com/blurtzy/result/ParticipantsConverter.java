package com.blurtzy.result;

import java.util.List;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Participants are always read and written with their game, so they live in one JSON column. */
@Converter
public class ParticipantsConverter implements AttributeConverter<List<Participant>, String> {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();
    private static final TypeReference<List<Participant>> TYPE = new TypeReference<>() {
    };

    @Override
    public String convertToDatabaseColumn(List<Participant> participants) {
        return MAPPER.writeValueAsString(participants == null ? List.of() : participants);
    }

    @Override
    public List<Participant> convertToEntityAttribute(String json) {
        return json == null ? List.of() : MAPPER.readValue(json, TYPE);
    }
}
