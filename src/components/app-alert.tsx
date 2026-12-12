import { Modal, Pressable, Text, View } from "react-native";

export type AlertVariant = "success" | "error" | "warning" | "info";

type AppAlertProps = {
    visible: boolean;
    title: string;
    message: string;
    variant?: AlertVariant;
    primaryText?: string;
    secondaryText?: string;
    onPrimary: () => void;
    onSecondary?: () => void;
    onClose: () => void;
};

const styles = {
    success: {
        icon: "✓",
        iconBg: "bg-emerald-100",
        iconColor: "text-emerald-700",
        button: "bg-violet-600",
    },
    error: {
        icon: "!",
        iconBg: "bg-red-100",
        iconColor: "text-red-600",
        button: "bg-red-600",
    },
    warning: {
        icon: "!",
        iconBg: "bg-amber-100",
        iconColor: "text-amber-700",
        button: "bg-violet-600",
    },
    info: {
        icon: "i",
        iconBg: "bg-violet-100",
        iconColor: "text-violet-700",
        button: "bg-violet-600",
    },
};

export default function AppAlert({
    visible,
    title,
    message,
    variant = "info",
    primaryText = "U redu",
    secondaryText,
    onPrimary,
    onSecondary,
    onClose,
}: AppAlertProps) {
    const style = styles[variant];

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 items-center justify-center bg-black/40 px-6">
                <View className="w-full max-w-sm rounded-3xl bg-white p-6">
                    <View
                        className={`mb-5 h-14 w-14 items-center justify-center rounded-2xl ${style.iconBg}`}
                    >
                        <Text
                            className={`text-2xl font-bold ${style.iconColor}`}
                        >
                            {style.icon}
                        </Text>
                    </View>

                    <Text className="text-xl font-bold text-gray-900">
                        {title}
                    </Text>

                    <Text className="mt-2 text-sm leading-6 text-gray-500">
                        {message}
                    </Text>

                    <View className="mt-7 flex-row gap-3">
                        {secondaryText && (
                            <Pressable
                                onPress={onSecondary ?? onClose}
                                className="flex-1 items-center rounded-xl bg-gray-100 py-3.5"
                            >
                                <Text className="font-semibold text-gray-700">
                                    {secondaryText}
                                </Text>
                            </Pressable>
                        )}

                        <Pressable
                            onPress={onPrimary}
                            className={`flex-1 items-center rounded-xl py-3.5 ${style.button}`}
                        >
                            <Text className="font-bold text-white">
                                {primaryText}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

export type AlertState = {
    title: string;
    message: string;
    variant: AlertVariant;
    primaryText?: string;
    secondaryText?: string;
    onConfirm?: () => void;
};
