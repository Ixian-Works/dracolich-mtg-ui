// Login modal — username/password form against user-api POST /auth/login.

import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router, useLocalSearchParams } from "expo-router";

import { controlState } from "@/lib/a11y";
import { GUEST, signInLine } from "@/lib/copy";
import { useGuest } from "@/lib/guest-decks";
import { z } from "zod";

import { FormField } from "@/components/form-field";
import { BrandMark } from "@/components/ui/brand-mark";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { alpha, palette } from "@/lib/tokens";

const schema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const { login } = useAuth();
  // A key for why sign-in was opened, such as "favorites". The line shown is
  // always one of ours, from lib/copy.ts.
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const guestDecks = useGuest().guest.decks;
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    try {
      await login(values.username, values.password);
      // Successful login — close the modal and the app's auth state updates everywhere
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Sign in failed. Please try again.";
      setServerError(msg);
    }
  }

  return (
    // KeyboardAvoidingView lifts the form above the on-screen keyboard so
    // focused inputs stay visible while typing. iOS uses "padding" (the
    // host view adds bottom padding); Android handles it natively via the
    // window soft input mode. Web no-ops. ScrollView inside lets users
    // scroll past the form if it grows taller than the visible area.
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
      className="bg-lair-900"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          className="w-full max-w-md self-center rounded-lg border border-hairline p-8"
        style={{
          backgroundColor: alpha(palette.lair800, 0.78),
          ...(Platform.OS === "web"
            ? ({
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                boxShadow: `0 0 32px ${alpha(palette.soulfire, 0.25)}`,
              } as object)
            : {
                shadowColor: palette.soulfire,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 18,
              }),
        }}
      >
        <View className="mb-6 items-center">
          <BrandMark size={48} />
        </View>
        <Text
          className="mb-2 text-center text-bone text-title"
          style={Platform.OS === "web" ? ({ textShadow: `0 0 20px ${alpha(palette.soulfire, 0.4)}` } as object) : undefined}
        >
          Sign in
        </Text>
        <Text className="mb-8 text-center text-bone-dim text-body">
          {guestDecks.length > 0 && !reason ? GUEST.comesWithYou(guestDecks.map((deck) => deck.name)) : signInLine(reason)}
        </Text>

        <FormField
          name="username"
          label="Username"
          control={control}
          error={errors.username?.message}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={handleSubmit(onSubmit)}
        />

        <FormField
          name="password"
          label="Password"
          control={control}
          error={errors.password?.message}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit(onSubmit)}
        />

        {serverError && (
          <View className="mb-4 rounded-md bg-danger/20 p-3">
            <Text className="text-danger text-body">{serverError}</Text>
          </View>
        )}

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          accessibilityRole="button"
          accessibilityLabel="Sign in"
          {...controlState({ busy: isSubmitting, disabled: isSubmitting })}
          className={`mt-2 items-center rounded-md py-3 ${
            isSubmitting ? "bg-soulfire/60" : "bg-soulfire"
          }`}
          style={
            isSubmitting
              ? undefined
              : Platform.OS === "web"
                ? ({ boxShadow: `0 0 18px ${alpha(palette.soulfire, 0.5)}` } as object)
                : {
                    shadowColor: palette.soulfire,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.5,
                    shadowRadius: 12,
                  }
          }
        >
          {isSubmitting ? (
            <ActivityIndicator color={palette.white} />
          ) : (
            <Text className="text-white text-label">Sign in</Text>
          )}
        </Pressable>

        <View className="mt-6 flex-row justify-center">
          <Text className="text-bone-dim text-body">Don&apos;t have an account? </Text>
          <Link href="/signup" replace asChild>
            <Pressable>
              <Text className="text-hoard-gold text-body">Sign up</Text>
            </Pressable>
          </Link>
        </View>

        <Pressable
          onPress={() => router.back()}
          className="mt-8 items-center"
        >
          <Text className="text-bone-dim text-body">Cancel</Text>
        </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
