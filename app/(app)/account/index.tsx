import { Pressable, Text, View } from "react-native";
import { Link } from "expo-router";
import { useAuth } from "@/lib/auth";

export default function AccountScreen() {
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-hoard-gold text-title">Sign in</Text>
        <Text className="mt-2 text-center text-bone-dim text-body">
          Sign in to save decks under your name and favorite cards.
        </Text>
        <Link href="/login" asChild>
          <Pressable className="mt-6 rounded-md bg-hoard-gold px-6 py-3">
            <Text className="text-lair-900 text-label">Continue</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  return (
    <View className="flex-1 p-6">
      <Text className="text-bone text-name">{user.username}</Text>
      <Text className="mt-1 text-bone-dim text-body">{user.accessLevel}</Text>

      <View className="mt-8 gap-2">
        <MenuItem label="My decks" href="/decks?view=mine" />
        <MenuItem label="Favorites" href="/account/favorites" />
        <MenuItem label="Settings" href="/account/settings" />
      </View>

      <Pressable
        onPress={logout}
        className="mt-12 self-start rounded-md border border-danger px-6 py-3"
      >
        <Text className="text-danger text-body">Sign out</Text>
      </Pressable>
    </View>
  );
}

function MenuItem({ label, href }: { label: string; href: string }) {
  return (
    <Link href={href as any} asChild>
      <Pressable className="border-b border-hairline py-3">
        <Text className="text-bone text-body">{label}</Text>
      </Pressable>
    </Link>
  );
}
