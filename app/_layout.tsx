// Root layout — wraps everything in providers (Query, Auth, SafeArea).
// Imports global.css to bootstrap NativeWind.
//
// Font loading: Cinzel for titles, Source Sans 3 for everything else. We
// block the splash screen on the font load so text doesn't change face after
// the first frame. If the load fails (e.g. offline on a fresh native install),
// we proceed anyway with the fallbacks.
//
// There is no app-wide default on native: React 19 ignores defaultProps on
// Text, so every <Text> names one of the text styles in lib/tokens.js.

import "../global.css";

// One import per file: the packages' index files would bundle every weight.
import { Cinzel_600SemiBold } from "@expo-google-fonts/cinzel/600SemiBold";
import { Cinzel_700Bold } from "@expo-google-fonts/cinzel/700Bold";
// This hook and not expo-font's, which says "loaded" during the web export. The
// export would then hold whole pages drawn for a window 0 wide, and they would
// not match the browser's first render (React error #418).
import { useFonts } from "@expo-google-fonts/cinzel/useFonts";
import { SourceSans3_400Regular } from "@expo-google-fonts/source-sans-3/400Regular";
import { SourceSans3_400Regular_Italic } from "@expo-google-fonts/source-sans-3/400Regular_Italic";
import { SourceSans3_600SemiBold } from "@expo-google-fonts/source-sans-3/600SemiBold";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DialogProvider } from "@/components/dialog-provider";
import { FeedbackProvider } from "@/components/feedback-provider";
import { HoverPreviewProvider } from "@/components/hover-preview";
import { AuthProvider } from "@/lib/auth";
import { GuestDeckKeeper } from "@/lib/guest-decks";
import { QueryProvider } from "@/lib/query-client";
import { palette } from "@/lib/tokens";

SplashScreen.preventAutoHideAsync().catch(() => {
  // Pre-mount race — already auto-hid. Safe to ignore.
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cinzel_600SemiBold,
    Cinzel_700Bold,
    SourceSans3_400Regular,
    SourceSans3_400Regular_Italic,
    SourceSans3_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <AuthProvider>
            <DialogProvider>
              <FeedbackProvider>
                <GuestDeckKeeper />
                <HoverPreviewProvider>
                  <StatusBar style="light" />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: palette.lair900 },
                    }}
                  >
                    <Stack.Screen name="(app)" />
                    <Stack.Screen name="login" options={{ presentation: "modal" }} />
                    <Stack.Screen name="signup" options={{ presentation: "modal" }} />
                  </Stack>
                </HoverPreviewProvider>
              </FeedbackProvider>
            </DialogProvider>
          </AuthProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
