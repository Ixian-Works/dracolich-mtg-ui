// FeedbackProvider — small toast banner: at the top of the viewport on a
// phone, at the bottom and centred on the content on a wide screen (D110,
// D170; lib/toast-placement.ts). Replaces an earlier Modal-based design that stacked badly
// with confirmDialog (RN's <Modal> close+open race on the same tick
// would swallow the second mount, leaving the user staring at a frozen
// "Deleting…" forever).
//
// The toast renders as an absolutely-positioned card inside the
// provider's host View — no <Modal>, so there's nothing for confirmDialog
// to race with. Safe-area aware on iOS.
//
// API is unchanged: `showFeedback({ kind, title, ... })` returns a
// handle with `update()` to transition state and `close()` to dismiss.

import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  SlideInUp,
  SlideOutUp,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  type FeedbackHandle,
  type FeedbackState,
  clearFeedbackHandler,
  setFeedbackHandler,
} from "@/lib/feedback";
import { useSidePanel } from "@/lib/side-panel";
import {
  TOAST_ENTER_MS,
  TOAST_LEAVE_MS,
  TOAST_RISE,
  panelShift,
  toastPlacement,
} from "@/lib/toast-placement";
import { alpha, palette, radii } from "@/lib/tokens";

const DEFAULT_SUCCESS_MS = 1500;

// motion.md: a wide toast rises 16 points over `move` with `ease-out`, and
// leaves over `quick` with `ease-in`. Only opacity and transforms move.
const EASE_OUT = Easing.bezier(0.2, 0, 0, 1);
const EASE_IN = Easing.bezier(0.4, 0, 1, 1);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<FeedbackState | null>(null);
  // Bumped on every update so the toast remounts and re-runs its
  // entrance animation when content changes (loading → success).
  const [iter, setIter] = useState(0);
  // A wide toast that is closing stays mounted while it fades (WideToastMotion).
  const [leaving, setLeaving] = useState(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  // While the card's side panel is open the toast centres on what it leaves,
  // and follows the panel in and out over the panel's own time (D170).
  const panel = useSidePanel();
  const idle = useSharedValue(0);
  const panelProgress = panel?.progress ?? idle;
  const panelWidth = panel?.width ?? 0;
  const placement = toastPlacement(windowWidth, insets, panel?.onScreen ? panelWidth : 0);
  const wide = placement.edge === "bottom";
  // The handlers below are registered once, so they read the edge through a ref.
  const wideRef = useRef(wide);
  wideRef.current = wide;
  const followPanel = useAnimatedStyle(
    () => ({ transform: [{ translateX: wide ? panelShift(panelWidth, panelProgress.value) : 0 }] }),
    [wide, panelWidth, panelProgress],
  );

  function clearTimer() {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }

  function scheduleAutoClose(state: FeedbackState) {
    clearTimer();
    if (state.kind !== "success" && state.kind !== "info") return;
    const ms = state.autoCloseMs ?? DEFAULT_SUCCESS_MS;
    if (ms <= 0) return;
    autoCloseTimerRef.current = setTimeout(() => {
      autoCloseTimerRef.current = null;
      closeToast();
    }, ms);
  }

  // On a phone the toast unmounts and its layout animation plays its exit. On a
  // wide screen it fades where it is first, then unmounts (WideToastMotion).
  function closeToast() {
    clearTimer();
    if (wideRef.current) setLeaving(true);
    else setActive(null);
  }

  function show(state: FeedbackState) {
    setLeaving(false);
    setActive(state);
    setIter((n) => n + 1);
    scheduleAutoClose(state);
  }

  useEffect(() => {
    setFeedbackHandler((initial): FeedbackHandle => {
      show(initial);
      return { update: show, close: closeToast };
    });
    return clearFeedbackHandler;
    // show / closeToast only use refs and state setters, which don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup on unmount.
  useEffect(() => clearTimer, []);

  const dismiss = closeToast;

  // Stable, so a render during the fade doesn't start the fade again.
  const left = useCallback(() => {
    setLeaving(false);
    setActive(null);
  }, []);

  // A fade only a wide screen plays: if the window turns narrow during it,
  // the toast goes at once, as a phone's does.
  useEffect(() => {
    if (leaving && !wide) left();
  }, [leaving, wide, left]);

  // Errors stay until dismissed (they carry information the user needs
  // to read). Loading + success are non-tap-dismissible (loading is
  // busy; success auto-closes on its own).
  const tapToDismiss = active?.kind === "error" || active?.kind === "info";

  return (
    <View style={{ flex: 1 }}>
      {children}
      {/* The host stays mounted, so the toast inside it can play its exit.
          pointerEvents: "box-none" lets taps pass through except on the
          Pressable child (which handles its own taps for errors). */}
      <Animated.View
        pointerEvents="box-none"
        style={[{ ...placement.host, zIndex: 9999, alignItems: "center" }, followPanel]}
      >
        {active && (
          <ToastMotion
            key={iter}
            wide={wide}
            leaving={leaving}
            reduceMotion={reduceMotion}
            onLeft={left}
            style={placement.fitsItsWords ? { maxWidth: placement.maxWidth } : { width: "100%", maxWidth: placement.maxWidth }}
          >
          <Pressable
            onPress={tapToDismiss ? dismiss : undefined}
            // Card-sized, not the whole screen. On a phone it fills its
            // host up to 420; on a wide screen it is as wide as its words,
            // up to 480 and never wider than the content less 32 (D110, D170).
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              padding: 14,
              borderRadius: radii.lg,
              borderWidth: 1,
              borderColor: borderColorFor(active.kind),
              backgroundColor: alpha(palette.lair800, 0.96),
              shadowColor: palette.black,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.4,
              shadowRadius: 18,
              ...(Platform.OS === "web"
                ? ({
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                  } as object)
                : {}),
            }}
          >
            <FeedbackIcon kind={active.kind} />
            <View style={placement.fitsItsWords ? { flexShrink: 1 } : { flex: 1 }}>
              {/* The title wraps and is never cut; a run with no space breaks anywhere (Alia, on #74). */}
              <Text className="text-bone text-label" style={TITLE_WRAP}>
                {active.title}
              </Text>
              {active.message && (
                <Text
                  className="text-bone-dim text-caption"
                  style={{ marginTop: 2 }}
                  numberOfLines={2}
                >
                  {active.message}
                </Text>
              )}
            </View>
            {active.action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const { onPress } = active.action!;
                  dismiss();
                  onPress();
                }}
                hitSlop={8}
                style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 8 }}
              >
                <Text className="text-soulfire text-label">
                  {active.action.label}
                </Text>
              </Pressable>
            )}
            {tapToDismiss && (
              <Ionicons name="close" size={18} color={palette.boneDim} />
            )}
          </Pressable>
          </ToastMotion>
        )}
      </Animated.View>
    </View>
  );
}

/**
 * How the toast comes and goes. On a phone, the layout animations it has always
 * had. On a wide screen it rises and fades in, and fades out where it is, on
 * shared values: reanimated's web layout animations pin a view with a custom
 * keyframe in place once it has entered, which strands a toast whose host has
 * since moved, as when the side panel closes (D170).
 */
function ToastMotion({
  wide,
  leaving,
  reduceMotion,
  onLeft,
  style,
  children,
}: {
  wide: boolean;
  leaving: boolean;
  reduceMotion: boolean;
  onLeft: () => void;
  style: object;
  children: ReactNode;
}) {
  if (!wide) {
    return (
      <Animated.View
        entering={SlideInUp.duration(180)}
        exiting={SlideOutUp.duration(140)}
        pointerEvents="box-none"
        style={style}
      >
        {children}
      </Animated.View>
    );
  }
  return (
    <WideToastMotion leaving={leaving} reduceMotion={reduceMotion} onLeft={onLeft} style={style}>
      {children}
    </WideToastMotion>
  );
}

function WideToastMotion({
  leaving,
  reduceMotion,
  onLeft,
  style,
  children,
}: {
  leaving: boolean;
  reduceMotion: boolean;
  onLeft: () => void;
  style: object;
  children: ReactNode;
}) {
  // 0 below its place, 1 in it. With less motion asked for it starts in place.
  const rise = useSharedValue(reduceMotion ? 1 : 0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    rise.value = withTiming(1, { duration: TOAST_ENTER_MS, easing: EASE_OUT });
    opacity.value = withTiming(1, { duration: reduceMotion ? TOAST_LEAVE_MS : TOAST_ENTER_MS, easing: EASE_OUT });
    // Once, as it mounts: a new toast is a new mount (its key changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!leaving) return;
    opacity.value = withTiming(0, { duration: TOAST_LEAVE_MS, easing: EASE_IN }, (finished) => {
      if (finished) runOnJS(onLeft)();
    });
  }, [leaving, opacity, onLeft]);

  const motion = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: (1 - rise.value) * TOAST_RISE }],
  }));

  return (
    <Animated.View pointerEvents="box-none" style={[style, motion]}>
      {children}
    </Animated.View>
  );
}

// Native Text breaks a word longer than its line by itself; the web needs telling.
const TITLE_WRAP = Platform.OS === "web" ? ({ overflowWrap: "anywhere" } as object) : undefined;

function borderColorFor(kind: FeedbackState["kind"]): string {
  switch (kind) {
    case "loading":
      return alpha(palette.soulfire, 0.45);
    case "success":
      return alpha(palette.success, 0.45);
    case "error":
      return alpha(palette.danger, 0.45);
    case "info":
      return palette.edge;
  }
}

function FeedbackIcon({ kind }: { kind: FeedbackState["kind"] }) {
  // Small circular icon — 36px so it sits beside the title nicely
  // without dominating the toast.
  if (kind === "loading") {
    return (
      <View
        className="items-center justify-center rounded-full bg-soulfire/15"
        style={{ width: 36, height: 36 }}
      >
        <ActivityIndicator size="small" color={palette.soulfire} />
      </View>
    );
  }
  if (kind === "success") {
    return (
      <View
        className="items-center justify-center rounded-full bg-success/15"
        style={{ width: 36, height: 36 }}
      >
        <Ionicons name="checkmark" size={22} color={palette.success} />
      </View>
    );
  }
  if (kind === "info") {
    return (
      <View className="items-center justify-center rounded-full bg-lair-700" style={{ width: 36, height: 36 }}>
        <Ionicons name="information-circle-outline" size={22} color={palette.boneDim} />
      </View>
    );
  }
  return (
    <View
      className="items-center justify-center rounded-full bg-danger/15"
      style={{ width: 36, height: 36 }}
    >
      <Ionicons name="alert-circle" size={22} color={palette.danger} />
    </View>
  );
}
