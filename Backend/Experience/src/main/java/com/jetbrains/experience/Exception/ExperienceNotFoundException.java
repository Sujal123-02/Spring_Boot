package com.jetbrains.experience.Exception;

import java.util.UUID;

public class ExperienceNotFoundException extends RuntimeException {
 public ExperienceNotFoundException(UUID id) {
     super("Experience not found with id"+id);

 }
}
