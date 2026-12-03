// The one notice on a guest deck: how long it is kept on this device, and how
// to keep it. A line on a wide screen, a chip with a sheet on a phone. It can't
// be closed, because it is true for as long as it shows.
// Laid out by Alia on Ixian-Works/dracolich-mtg-ui#33.

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, Text, View, useWindowDimensions } from "react-native";

import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { Sheet } from "@/components/sheet";
import { GUEST, guestTimeShort } from "@/lib/copy";
import { useGuestTimeLeft } from "@/lib/guest-decks";
import { palette } from "@/lib/tokens";

const WIDE_BREAKPOINT = 768;
const WARN_UNDER_MS = 2 * 3_600_000;

/** `several` is for the Decks screen: a line at every width, whose two actions are the buttons under it. */
export function GuestNotice({ several }: { several?: boolean }) {
  const { width } = useWindowDimensions();
  const left = useGuestTimeLeft();
  const [open, setOpen] = useState(false);
  const warning = left < WARN_UNDER_MS;
  const sentence = several ? GUEST.noticeSeveral(left) : GUEST.notice(left);
  const signUp = several ? GUEST.signUpToKeepThem : GUEST.signUpToKeep;
  const icon = (
    <Ionicons
      name={warning ? "warning-outline" : "information-circle-outline"}
      size={18}
      color={warning ? palette.warning : palette.boneDim}
    />
  );
  const spoken = <Spoken sentence={sentence} warning={warning} />;

  if (several !== undefined) {
    return (
      <View style={{ gap: 12 }}>
        <View className="flex-row items-center rounded-md bg-lair-700 px-4 py-3" style={{ gap: 12 }}>
          {icon}
          <Text className={warning ? "flex-1 text-warning text-body" : "flex-1 text-bone text-body"}>{sentence}</Text>
        </View>
        <View className="flex-row flex-wrap" style={{ gap: 12 }}>
          <PrimaryButton label={signUp} onPress={() => router.push("/signup")} />
          <SecondaryButton label={GUEST.signIn} onPress={() => router.push("/login")} />
        </View>
        {spoken}
      </View>
    );
  }

  if (width >= WIDE_BREAKPOINT) {
    return (
      <View className="mb-5 flex-row flex-wrap items-center rounded-md bg-lair-700 px-4" style={{ gap: 12, minHeight: 44 }}>
        {icon}
        <Text className={warning ? "text-warning text-body" : "text-bone text-body"}>{sentence}</Text>
        <TextAction label={signUp} onPress={() => router.push("/signup")} />
        <TextAction label={GUEST.signIn} onPress={() => router.push("/login")} />
        {spoken}
      </View>
    );
  }

  // Closed before leaving: a sheet left open would lie over the sign-in screen.
  const go = (to: "/signup" | "/login") => {
    setOpen(false);
    router.push(to);
  };
  return (
    <View className="self-start">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sentence}
        onPress={() => setOpen(true)}
        className="flex-row items-center rounded-full border px-3"
        style={{ gap: 6, minHeight: 44, borderColor: warning ? palette.warning : palette.edge }}
      >
        {icon}
        <Text className={warning ? "text-warning text-caption" : "text-bone-dim text-caption"}>
          {`${GUEST.chip} · ${guestTimeShort(left)}`}
        </Text>
      </Pressable>
      <Sheet visible={open} title={GUEST.chip} onClose={() => setOpen(false)}>
        <Text className="mb-4 text-bone text-body">{sentence}</Text>
        <View className="flex-row flex-wrap" style={{ gap: 12 }}>
          <PrimaryButton label={signUp} onPress={() => go("/signup")} />
          <SecondaryButton label={GUEST.signIn} onPress={() => go("/login")} />
        </View>
      </Sheet>
      {spoken}
    </View>
  );
}

function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: "center" }}>
      <Text className="text-soulfire text-label">{label}</Text>
    </Pressable>
  );
}

/** Announces the notice when it appears and when it becomes a warning, and not every time the hours change. */
function Spoken({ sentence, warning }: { sentence: string; warning: boolean }) {
  const latest = useRef(sentence);
  latest.current = sentence;
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(latest.current);
    else setSaid(latest.current);
  }, [warning]);
  return (
    <Text
      testID="guest-notice-spoken"
      accessibilityLiveRegion="polite"
      className="text-caption"
      style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", color: palette.lair700 }}
    >
      {said}
    </Text>
  );
}
