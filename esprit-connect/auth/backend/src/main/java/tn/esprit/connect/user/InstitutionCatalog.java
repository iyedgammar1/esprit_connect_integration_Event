package tn.esprit.connect.user;

import java.util.List;
import java.util.Set;

public final class InstitutionCatalog {

    public static final List<String> OPTIONS = List.of(
            "ESE - Esprit School of Engineering",
            "ESB - Esprit School of Business",
            "ESM - Esprim Monastir",
            "Evening Classes",
            "Dual Studies"
    );

    private static final Set<String> ALLOWED = Set.copyOf(OPTIONS);

    private InstitutionCatalog() {}

    public static boolean isValid(String institution) {
        return institution != null && ALLOWED.contains(institution.trim());
    }
}
