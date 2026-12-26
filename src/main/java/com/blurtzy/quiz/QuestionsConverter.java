package com.blurtzy.quiz;

import java.util.List;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Questions are always read and written with their quiz, so they live in one JSON column. */
@Converter
public class QuestionsConverter implements AttributeConverter<List<Question>, String> {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();
    private static final TypeReference<List<Question>> TYPE = new TypeReference<>() {
    };

    @Override
    public String convertToDatabaseColumn(List<Question> questions) {
        return MAPPER.writeValueAsString(questions == null ? List.of() : questions);
    }

    @Override
    public List<Question> convertToEntityAttribute(String json) {
        return json == null ? List.of() : MAPPER.readValue(json, TYPE);
    }
}
