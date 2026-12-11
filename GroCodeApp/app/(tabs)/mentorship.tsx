import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, Text, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import MentorshipRequestCard from "../../components/MentorshipRequestCard";
import * as Haptics from "expo-haptics";

export default function MentorshipScreen() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const fetchRequests = async () => {
    try {
      const response = await api.get("/mentorship");
      setRequests(response.data);
    } catch (error) {
      console.error("Error fetching mentorship requests:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleUpdateStatus = async (requestId: string, status: "ACCEPTED" | "REJECTED") => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await api.patch("/mentorship", { requestId, status });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", `Request ${status.toLowerCase()} successfully`);
      fetchRequests();
    } catch (error) {
      console.error("Error updating status:", error);
      Alert.alert("Error", "Could not update request status");
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-slate-50 dark:bg-black">
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-black" edges={['top']}>
      <View className="px-6 py-6 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
        <Text className="text-2xl font-bold text-slate-900 dark:text-white">Mentorship Hub</Text>
        <Text className="text-slate-500 dark:text-slate-400">Manage your connections and requests.</Text>
      </View>

      <View className="flex-1">
        <FlashList
          data={requests}
          renderItem={({ item }) => (
            <MentorshipRequestCard 
              request={item} 
              isSenior={user?.role === "SENIOR"} 
              onUpdateStatus={handleUpdateStatus}
            />
          )}
          estimatedItemSize={150}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
          ListEmptyComponent={
            <View className="py-20 items-center">
              <Text className="text-slate-400 dark:text-slate-600 text-lg">No requests found.</Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}
