package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubPostReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ClubPostReplyRepository extends JpaRepository<ClubPostReply, UUID> {
    List<ClubPostReply> findByPostIdOrderByCreatedAtAsc(UUID postId);
    List<ClubPostReply> findByPostIdInOrderByCreatedAtAsc(Collection<UUID> postIds);
}
