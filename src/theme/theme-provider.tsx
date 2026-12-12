import * as SplashScreen from "expo-splash-screen";
import { useSQLiteContext } from "expo-sqlite";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
export type ThemeMode = "light" | "dark" | "system";

void SplashScreen.preventAutoHideAsync();

type ThemeContextType = {
    theme: ThemeMode;
    isDark: boolean;
    setTheme: (theme: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
    const db = useSQLiteContext();
    const { colorScheme, setColorScheme } = useNativeWindColorScheme();

    const [theme, setThemeState] = useState<ThemeMode>("system");
    const [initialized, setInitialized] = useState(false);

    useEffect(() => {
        let mounted = true;

        const initializeTheme = async () => {
            try {
                await db.execAsync(`
                    CREATE TABLE IF NOT EXISTS app_settings (
                        setting_key TEXT PRIMARY KEY NOT NULL,
                        setting_value TEXT NOT NULL
                    );
                `);

                const result = await db.getFirstAsync<{
                    setting_value: string;
                }>(
                    `SELECT setting_value
                     FROM app_settings
                     WHERE setting_key = ?`,
                    ["theme"],
                );

                const savedTheme =
                    result?.setting_value === "light" ||
                    result?.setting_value === "dark" ||
                    result?.setting_value === "system"
                        ? result.setting_value
                        : "system";

                if (!mounted) return;

                setThemeState(savedTheme);
                setColorScheme(savedTheme);
            } catch (error) {
                console.error("Greška pri učitavanju teme:", error);
                setColorScheme("system");
            } finally {
                if (mounted) setInitialized(true);
            }
        };

        void initializeTheme();

        return () => {
            mounted = false;
        };
    }, [db, setColorScheme]);

    const setTheme = useCallback(
        async (nextTheme: ThemeMode) => {
            setThemeState(nextTheme);
            setColorScheme(nextTheme);

            try {
                await db.runAsync(
                    `INSERT INTO app_settings (setting_key, setting_value)
                     VALUES (?, ?)
                     ON CONFLICT(setting_key)
                     DO UPDATE SET setting_value = excluded.setting_value`,
                    ["theme", nextTheme],
                );
            } catch (error) {
                console.error("Greška pri čuvanju teme:", error);
            }
        },
        [db, setColorScheme],
    );

    const isDark =
        theme === "dark" || (theme === "system" && colorScheme === "dark");

    useEffect(() => {
        if (initialized) void SplashScreen.hideAsync();
    }, [initialized]);

    if (!initialized) {
        return null;
    }

    return (
        <ThemeContext.Provider value={{ theme, isDark, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useAppTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error(
            "useAppTheme mora biti korišćen unutar AppThemeProvider.",
        );
    }

    return context;
}
