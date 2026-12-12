import { initializeDatabase } from "@/database/initialize";
import { AppThemeProvider, useAppTheme } from "@/theme/theme-provider";
import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider as RouterThemeProvider,
    Stack,
} from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "../global.css";

function AppNavigation() {
    const { isDark } = useAppTheme();

    return (
        <RouterThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
            <StatusBar style={isDark ? "light" : "dark"} />

            <Stack
                screenOptions={{
                    headerStyle: {
                        backgroundColor: isDark ? "#171321" : "#F8F7FC",
                    },
                    headerTintColor: isDark ? "#A78BFA" : "#6D28D9",
                    headerTitleStyle: {
                        fontWeight: "bold",
                    },
                    headerShadowVisible: false,
                    contentStyle: {
                        backgroundColor: isDark ? "#171321" : "#F8F7FC",
                    },
                }}
            >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                    name="create-plan"
                    options={{
                        title: "Novi plan",
                        headerBackTitle: "Nazad",
                    }}
                />
                <Stack.Screen
                    name="create-receipt"
                    options={{
                        title: "Novi račun",
                        headerBackTitle: "Nazad",
                    }}
                />
                <Stack.Screen
                    name="plan-details"
                    options={{
                        title: "Detalji plana",
                        headerBackTitle: "Nazad",
                    }}
                />
                <Stack.Screen
                    name="receipt-details"
                    options={{
                        title: "Detalji računa",
                        headerBackTitle: "Nazad",
                    }}
                />
            </Stack>
        </RouterThemeProvider>
    );
}

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <KeyboardProvider>
                <SQLiteProvider
                    databaseName="price-tracker.db"
                    onInit={initializeDatabase}
                >
                    <AppThemeProvider>
                        <AppNavigation />
                    </AppThemeProvider>
                </SQLiteProvider>
            </KeyboardProvider>
        </SafeAreaProvider>
    );
}
