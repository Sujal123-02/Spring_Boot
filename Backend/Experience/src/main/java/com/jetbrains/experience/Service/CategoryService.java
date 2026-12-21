package com.jetbrains.experience.Service;

import com.jetbrains.experience.DTO.request.CreateCategoryRequest;
import com.jetbrains.experience.DTO.request.UpdateCategoryRequest;
import com.jetbrains.experience.DTO.response.CategoryResponse;

import java.util.List;
import java.util.UUID;

public interface CategoryService {
    CategoryResponse createCategory(CreateCategoryRequest request);

    CategoryResponse getCategoryById(UUID categoryId);

    List<CategoryResponse> getAllCategories();

    CategoryResponse updateCategory(UUID categoryId, UpdateCategoryRequest request);

    void deleteCategory(UUID categoryId);
}
