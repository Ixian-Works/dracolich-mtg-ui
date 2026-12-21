// A guest deck opened after its time: a screen, not an error.

import { router } from "expo-router";
import { Text, View } from "react-native";

import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { GUEST } from "@/lib/copy";

export function GuestDeckGone() {
  return (
    <View className="flex-1 items-center justify-center p-6" style={{ gap: 16 }}>
      <Text className="text-center text-bone text-title" accessibilityRole="header">
        {GUEST.goneTitle}
      </Text>
      <Text className="text-center text-bone-dim text-body-lg">{`${GUEST.period} ${GUEST.goneMore}`}</Text>
      <View className="flex-row flex-wrap justify-center" style={{ gap: 12 }}>
        <PrimaryButton label={GUEST.startNew} onPress={() => router.replace("/decks/new" as any)} />
        <SecondaryButton label={GUEST.signUp} onPress={() => router.push("/signup")} />
      </View>
    </View>
  );
}
