package top.izuna.foliamajor;

import java.util.Arrays;

final class TvUpdatePolicy {
    private TvUpdatePolicy() {}

    static boolean validName(String name) {
        return name != null && name.matches("Folia-Android-TV-[0-9]+[.][0-9]+[.][0-9]+-tv[.][0-9]+[.]apk");
    }

    static boolean accepts(String installedId, long installedCode, Object[] installedSignatures,
                           String incomingId, long incomingCode, Object[] incomingSignatures,
                           String versionName, String fileName) {
        return installedId != null && installedId.equals(incomingId)
            && incomingCode > installedCode
            && incomingSignatures != null && incomingSignatures.length > 0
            && incomingSignatures[0] != null && Arrays.equals(installedSignatures, incomingSignatures)
            && validName(fileName) && fileName.equals("Folia-Android-TV-" + versionName + ".apk");
    }
}
