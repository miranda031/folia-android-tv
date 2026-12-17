package top.izuna.foliamajor;

import org.junit.Test;
import static org.junit.Assert.*;

public class TvUpdatePolicyTest {
    private static final String FILE = "Folia-Android-TV-0.7.25-tv.28.apk";
    private static final String[] SIGNERS = {"release"};

    private boolean accepts(String id, long code, String[] signatures, String name) {
        return TvUpdatePolicy.accepts("app", 427, SIGNERS, id, code, signatures, "0.7.25-tv.28", name);
    }

    @Test public void allowsNewerSignedBuild() {
        assertTrue(accepts("app", 428, new String[]{"release"}, FILE));
    }

    @Test public void requiresSameAppAndNewerCode() {
        assertFalse(accepts("other", 428, SIGNERS, FILE));
        assertFalse(accepts("app", 427, SIGNERS, FILE));
        assertFalse(accepts("app", 426, SIGNERS, FILE));
    }

    @Test public void requiresMatchingSigners() {
        assertFalse(accepts("app", 428, null, FILE));
        assertFalse(accepts("app", 428, new String[0], FILE));
        assertFalse(accepts("app", 428, new String[]{"debug"}, FILE));
    }

    @Test public void requiresExactReleaseName() {
        assertFalse(accepts("app", 428, SIGNERS, FILE.replace("28", "29")));
        assertFalse(accepts("app", 428, SIGNERS, FILE.replace(".apk", "-test.apk")));
        assertFalse(accepts("app", 428, SIGNERS, "../" + FILE));
    }
}
