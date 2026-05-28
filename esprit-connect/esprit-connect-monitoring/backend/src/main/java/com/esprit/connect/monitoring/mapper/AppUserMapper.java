package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.AppUserResponse;
import com.esprit.connect.monitoring.dto.UserLocationResponse;
import com.esprit.connect.monitoring.dto.UserSummary;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.enums.PresenceStatus;
import org.springframework.stereotype.Component;

@Component
public class AppUserMapper {
    public AppUserResponse toResponse(AppUser user) {
        if (user == null) {
            return null;
        }
        return new AppUserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getAvatarUrl(),
                presenceOf(user),
                isOnline(user),
                user.getLocationCity(),
                user.getLocationCountry(),
                user.getLocationLabel(),
                user.getLocationAddress(),
                user.getLocationLatitude(),
                user.getLocationLongitude(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    public UserLocationResponse toLocationResponse(AppUser user) {
        if (user == null) {
            return null;
        }
        return new UserLocationResponse(
                user.getLocationLabel(),
                user.getLocationAddress(),
                user.getLocationCity(),
                user.getLocationCountry(),
                user.getLocationLatitude(),
                user.getLocationLongitude()
        );
    }

    public UserSummary toSummary(AppUser user) {
        if (user == null) {
            return null;
        }
        return new UserSummary(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getAvatarUrl(),
                presenceOf(user),
                isOnline(user),
                user.getLocationCity(),
                user.getLocationCountry(),
                user.getLocationLabel(),
                user.getLocationAddress(),
                user.getLocationLatitude(),
                user.getLocationLongitude()
        );
    }

    private PresenceStatus presenceOf(AppUser user) {
        return user.getPresenceStatus() == null ? PresenceStatus.OFFLINE : user.getPresenceStatus();
    }

    private boolean isOnline(AppUser user) {
        return presenceOf(user) == PresenceStatus.ONLINE;
    }
}
