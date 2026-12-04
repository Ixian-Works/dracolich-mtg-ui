// Export: the deck as text in a box the player can select, "Copy text" as
// the primary action, which says "Copied" for a moment, and on a phone "Share" for the system
// share sheet. Laid out by Alia on Ixian-Works/dracolich-mtg-ui#35.

import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, ScrollView, Share, Text, View } from "react-native";

import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { Sheet } from "@/components/sheet";
import { EXPORT_SHEET } from "@/lib/copy";
import { deckExportText } from "@/lib/deck-export";
import type { DeckDto } from "@/lib/queries/decks";
import { palette, tabular } from "@/lib/tokens";

const COPIED_MS = 2000;

export function ExportDeckSheet({ deck, visible, onClose }: { deck: DeckDto; visible: boolean; onClose: () => void }) {
  const text = deckExportText(deck);

  // The answer is on the sheet: a toast is drawn in the page, behind it.
  const [answer, setAnswer] = useState<"copied" | "failed" | null>(null);
  const back = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The width of "Copy text", kept while the shorter "Copied" shows, so that
  // the buttons beside it stay where they are.
  const [buttonWidth, setButtonWidth] = useState<number | undefined>(undefined);
  useEffect(() => {
    setAnswer(null);
    return () => clearTimeout(back.current);
  }, [visible]);

  const copyText = async () => {
    clearTimeout(back.current);
    setAnswer((shown) => (shown === "failed" ? null : shown));
    const copied = await Clipboard.setStringAsync(text).then(
      (done) => done !== false,
      () => false
    );
    setAnswer(copied ? "copied" : "failed");
    // The live regions below speak on the web and Android. iOS has none.
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(copied ? EXPORT_SHEET.copiedSpoken : EXPORT_SHEET.copyFailed);
    if (copied) back.current = setTimeout(() => setAnswer(null), COPIED_MS);
  };

  return (
    <Sheet visible={visible} title={EXPORT_SHEET.title} onClose={onClose}>
      <ScrollView
        style={{ maxHeight: 320, borderWidth: 1, borderColor: palette.edge, borderRadius: 8, backgroundColor: palette.lair900 }}
        contentContainerStyle={{ padding: 12 }}
      >
        <Text selectable testID="export-text" className="text-bone text-body" style={tabular}>
          {text}
        </Text>
      </ScrollView>
      <Text className="mt-2 text-bone-faint text-caption">{EXPORT_SHEET.caption}</Text>

      <View className="mt-4 flex-row flex-wrap" style={{ gap: 12 }}>
        <View
          testID="copy-button"
          style={{ minWidth: buttonWidth }}
          onLayout={(e) => {
            const { width } = e.nativeEvent.layout;
            if (answer !== "copied") setButtonWidth(width);
          }}
        >
          <PrimaryButton label={answer === "copied" ? EXPORT_SHEET.copied : EXPORT_SHEET.copyText} onPress={copyText} fill />
        </View>
        {Platform.OS !== "web" && (
          <SecondaryButton label={EXPORT_SHEET.share} onPress={() => Share.share({ message: text, title: deck.name }).catch(() => {})} />
        )}
        <SecondaryButton label={EXPORT_SHEET.close} onPress={onClose} />
      </View>
      <View accessibilityLiveRegion="polite">
        {answer === "failed" && (
          <View className="mt-3 flex-row items-center" style={{ gap: 6 }}>
            <Ionicons name="alert-circle" size={16} color={palette.danger} />
            <Text className="flex-1 text-danger text-body">{EXPORT_SHEET.copyFailed}</Text>
          </View>
        )}
      </View>
      {/* Only for a screen reader. Not transparent: Android skips what is. */}
      <Text
        testID="copy-spoken"
        className="text-caption"
        accessibilityLiveRegion="polite"
        style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", color: palette.lair800 }}
      >
        {answer === "copied" ? EXPORT_SHEET.copiedSpoken : ""}
      </Text>
    </Sheet>
  );
}
