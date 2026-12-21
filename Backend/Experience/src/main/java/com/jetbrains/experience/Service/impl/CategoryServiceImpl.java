package com.jetbrains.experience.Service.impl;

import com.jetbrains.experience.DTO.request.CreateCategoryRequest;
import com.jetbrains.experience.DTO.request.UpdateCategoryRequest;
import com.jetbrains.experience.DTO.response.CategoryResponse;
import com.jetbrains.experience.Exception.CategoryNotFoundException;
import com.jetbrains.experience.Mapper.CategoryMapper;
import com.jetbrains.experience.Repository.CategoryRepo;
import com.jetbrains.experience.Service.CategoryService;
import com.jetbrains.experience.entity.Category;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepo categoryRepo;
    private final CategoryMapper categoryMapper;

    @Override
    public CategoryResponse createCategory(CreateCategoryRequest request) {
        log.info("Creating category: {}", request.getName());

        Category category = Category.builder()
                .name(request.getName())
                .icon(request.getIcon())
                .build();

        Category saved = categoryRepo.save(category);
        return categoryMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(UUID categoryId) {
        log.info("Getting category: {}", categoryId);
        Category category = categoryRepo.findById(categoryId)
                .orElseThrow(() -> new CategoryNotFoundException(categoryId));
        return categoryMapper.toResponse(category);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {
        log.info("Getting all categories");
        return categoryRepo.findAll()
                .stream()
                .map(categoryMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public CategoryResponse updateCategory(UUID categoryId, UpdateCategoryRequest request) {
        log.info("Updating category: {}", categoryId);
        Category category = categoryRepo.findById(categoryId)
                .orElseThrow(() -> new CategoryNotFoundException(categoryId));

        if (request.getName() != null) {
            category.setName(request.getName());
        }
        if (request.getIcon() != null) {
            category.setIcon(request.getIcon());
        }

        Category updated = categoryRepo.save(category);
        return categoryMapper.toResponse(updated);
    }

    @Override
    public void deleteCategory(UUID categoryId) {
        log.info("Deleting category: {}", categoryId);
        Category category = categoryRepo.findById(categoryId)
                .orElseThrow(() -> new CategoryNotFoundException(categoryId));
        categoryRepo.delete(category);
    }
}
