import { useAppTheme } from "@/theme/theme-provider";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { type BottomTabBarProps, Tabs } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TABS = {
    home: { title: "Početna", icon: "home", outline: "home-outline" },
    plans: { title: "Planovi", icon: "list", outline: "list-outline" },
    receipts: { title: "Računi", icon: "receipt", outline: "receipt-outline" },
    settings: {
        title: "Podešavanja",
        icon: "settings",
        outline: "settings-outline",
    },
} as const;

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const { isDark } = useAppTheme();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        const show = Keyboard.addListener("keyboardDidShow", () =>
            setKeyboardOpen(true),
        );
        const hide = Keyboard.addListener("keyboardDidHide", () =>
            setKeyboardOpen(false),
        );

        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    if (keyboardOpen) return null;

    return (
        <View
            style={[
                styles.bar,
                {
                    bottom: insets.bottom + 16,
                    borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(255,255,255,0.25)",
                },
            ]}
        >
            <LinearGradient
                colors={
                    isDark
                        ? ["#5B21B6", "#4C1D95", "#2E1065"]
                        : ["#8B5CF6", "#6D28D9", "#4C1D95"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            {state.routes.map((route, index) => {
                const tab = TABS[route.name as keyof typeof TABS];
                if (!tab) return null;

                const focused = state.index === index;

                const onPress = () => {
                    const event = emitter.emit({
                        type: "tabPress",
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (!focused && !event.defaultPrevented) {
                        navigateToTab(route.key);
                    }
                };

                return (
                    <Pressable
                        key={route.key}
                        onPress={onPress}
                        accessibilityRole="tab"
                        accessibilityLabel={tab.title}
                        accessibilityState={{ selected: focused }}
                        style={styles.item}
                    >
                        <View
                            style={[
                                styles.circle,
                                focused && styles.circleActive,
                                focused &&
                                    isDark && {
                                        backgroundColor: "#EDE9FE",
                                    },
                            ]}
                        >
                            <Ionicons
                                name={focused ? tab.icon : tab.outline}
                                size={25}
                                color={
                                    focused
                                        ? "#6D28D9"
                                        : isDark
                                          ? "#DDD6FE"
                                          : "#FFFFFF"
                                }
                            />
                        </View>
                    </Pressable>
                );
            })}
        </View>
    );
}

export default function AppTabs() {
    return (
        <Tabs
            tabBar={(props) => <TabBar {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Tabs.Screen name="home" />
            <Tabs.Screen name="plans" />
            <Tabs.Screen name="receipts" />
            <Tabs.Screen name="settings" />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    bar: {
        position: "absolute",
        left: 20,
        right: 20,
        height: 64,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 32,
        borderWidth: 1,
        overflow: "hidden",
    },
    item: {
        flex: 1,
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    circle: {
        width: 44,
        height: 44,
        borderRadius: 23,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    circleActive: {
        backgroundColor: "#FFFFFF",
        borderRadius: 23,
    },
});
