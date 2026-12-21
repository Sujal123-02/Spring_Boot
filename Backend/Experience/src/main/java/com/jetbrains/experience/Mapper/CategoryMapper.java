package com.jetbrains.experience.Mapper;

import com.jetbrains.experience.DTO.response.CategoryResponse;
import com.jetbrains.experience.entity.Category;
import org.springframework.stereotype.Component;

@Component
public class CategoryMapper {

    public CategoryResponse toResponse(Category category) {
        return CategoryResponse.builder()
                .categoryId(category.getCategoryId())
                .name(category.getName())
                .icon(category.getIcon())
                .build();
    }
}
