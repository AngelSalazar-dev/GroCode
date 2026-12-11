import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Bell, Heart, MessageCircle, UserPlus, Star } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Animated, { FadeInRight } from "react-native-reanimated";

const NOTIFICATIONS = [
  {
    id: 1,
    type: "like",
    user: "Alex Rivera",
    action: "liked your post",
    time: "2m ago",
    read: false,
    icon: Heart,
    color: "#ef4444"
  },
  {
    id: 2,
    type: "mentorship",
    user: "Maria Garcia",
    action: "sent you a mentorship request",
    time: "15m ago",
    read: false,
    icon: UserPlus,
    color: "#6366f1"
  },
  {
    id: 3,
    type: "comment",
    user: "DevMaster",
    action: "commented: 'Great progress, keep it up!'",
    time: "1h ago",
    read: true,
    icon: MessageCircle,
    color: "#0ea5e9"
  },
  {
    id: 4,
    type: "system",
    user: "GrowCode",
    action: "you unlocked the 'First Post' badge!",
    time: "5h ago",
    read: true,
    icon: Star,
    color: "#eab308"
  }
];

export default function NotificationsScreen() {
  const router = useRouter();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="px-6 py-4 flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800">
        <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
                <ChevronLeft size={28} color="#64748b" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-slate-900 dark:text-white ml-2">Notifications</Text>
        </View>
        <TouchableOpacity>
            <Text className="text-indigo-600 font-bold">Mark all as read</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="bg-slate-50/50 dark:bg-black">
        {NOTIFICATIONS.length > 0 ? (
          <View className="py-4">
            {NOTIFICATIONS.map((notif, index) => {
              const Icon = notif.icon;
              return (
                <Animated.View 
                    key={notif.id} 
                    entering={FadeInRight.delay(index * 100)}
                >
                    <TouchableOpacity 
                        onPress={handlePress}
                        className={`flex-row items-center px-6 py-5 border-b border-slate-50 dark:border-slate-900/50 ${notif.read ? '' : 'bg-indigo-50/30 dark:bg-indigo-900/10'}`}
                    >
                        <View 
                            className="w-12 h-12 rounded-2xl items-center justify-center"
                            style={{ backgroundColor: `${notif.color}15` }}
                        >
                            <Icon size={24} color={notif.color} />
                        </View>
                        
                        <View className="flex-1 ml-4">
                            <Text className="text-slate-900 dark:text-slate-100 text-sm leading-5">
                                <Text className="font-bold">{notif.user}</Text> {notif.action}
                            </Text>
                            <Text className="text-slate-400 dark:text-slate-600 text-xs mt-1">{notif.time}</Text>
                        </View>

                        {!notif.read && (
                            <View className="w-2 h-2 rounded-full bg-indigo-600 ml-2" />
                        )}
                    </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <View className="flex-1 items-center justify-center py-20">
            <Bell size={64} color="#e2e8f0" />
            <Text className="text-slate-400 dark:text-slate-600 text-lg mt-4 font-medium">No notifications yet</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
