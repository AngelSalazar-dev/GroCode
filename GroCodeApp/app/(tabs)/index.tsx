import React, { useEffect, useState, useCallback } from "react";
import { View, ActivityIndicator, RefreshControl, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import api from "../../lib/api";
import PostCard from "../../components/PostCard";
import { Plus, Bell } from "lucide-react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

export default function FeedScreen() {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchPosts = async () => {
    try {
      const response = await api.get("/posts");
      // Handle both paginated shape { posts, pagination } and legacy array shape
      const data = response.data;
      setPosts(Array.isArray(data) ? data : (data?.posts ?? []));
    } catch (error) {
      console.error("Error fetching posts:", error);
      setPosts([]);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts();
  }, []);

  const handleCreatePost = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push("/modal");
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
      <View className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex-row justify-between items-center">
        <Text className="text-2xl font-bold text-slate-900 dark:text-white">GrowCode</Text>
        <TouchableOpacity 
            onPress={() => router.push("/notifications")}
            className="p-2 bg-slate-50 dark:bg-slate-800 rounded-2xl"
        >
            <Bell size={24} color="#6366f1" />
        </TouchableOpacity>
      </View>

      <View className="flex-1">
        <FlashList
          data={posts}
          renderItem={({ item }) => <PostCard post={item} />}
          keyExtractor={(item) => item.id}
          estimatedItemSize={200}
          contentContainerStyle={{ padding: 20 }}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              color="#4f46e5" 
              tintColor="#4f46e5"
            />
          }
          ListEmptyComponent={
            <View className="py-20 items-center">
              <Text className="text-slate-400 dark:text-slate-600 text-lg">No posts yet.</Text>
            </View>
          }
        />
      </View>

      <TouchableOpacity 
        activeOpacity={0.8}
        className="absolute bottom-8 right-8 w-16 h-16 bg-indigo-600 rounded-full items-center justify-center shadow-xl shadow-indigo-300 dark:shadow-indigo-900/40"
        onPress={handleCreatePost}
      >
        <Plus color="white" size={32} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
