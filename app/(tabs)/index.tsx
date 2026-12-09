
import { router } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import StudentItem from "@/components/student-item";
import StudentDetail from "@/components/student-detail";
import SearchBar from "@/components/search-bar";

import { Student } from "@/data/students";
import { useStudents } from "@/context/students-context";
import { useDebounce } from "@/hooks/use-debounce";

export default function HomeScreen() {
  // State 1: Search query
  const [query, setQuery] = useState<string>("");

  // State 2: Selected student
  const [selectedStudent, setSelectedStudent] =
    useState<Student | null>(null);

  // Ref for search input
  const searchRef = useRef<TextInput>(null);

  // Get students, loading status and error from global context
  const { students, isLoading, error } = useStudents();

  // Auto focus search bar after 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      searchRef.current?.focus();
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // Debounce search query
  const debouncedQuery = useDebounce(query, 300);

  // Toggle student selection
  const handleSelect = useCallback((student: Student) => {
    setSelectedStudent((prev) =>
      prev?.id === student.id ? null : student
    );
  }, []);

  // Find selected student from global student list
  const selected =
    students.find((s) => s.id === selectedStudent?.id) ?? null;

  // Filter students by name or department
  const filtered = useMemo(() => {
    return students.filter((s) => {
      const name = String(s?.name ?? "").toLowerCase();
      const department = String(s?.department ?? "").toLowerCase();
      const searchQuery = debouncedQuery.toLowerCase();

      return (
        name.includes(searchQuery) ||
        department.includes(searchQuery)
      );
    });
  }, [students, debouncedQuery]);

  // Loading state: waiting for the server
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.loadingText}>
          Loading students...
        </Text>
      </View>
    );
  }

  // Error state: server is unreachable or crashed
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>
          Connection Error
        </Text>

        <Text style={styles.errorText}>
          {error}
        </Text>
      </View>
    );
  }

  // Normal state
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.titleBar}>
        <Text style={styles.title}>Student Directory</Text>

        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/(tabs)/add-student")}
        >
          <Text style={styles.addButtonText}>+ Add</Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <SearchBar
        ref={searchRef}
        value={query}
        onChangeText={setQuery}
      />

      {/* Student List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <StudentItem
            student={item}
            onPress={handleSelect}
            isSelected={selectedStudent?.id === item.id}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              No students match "{query}"
            </Text>
          </View>
        }
      />

      {/* Student Details */}
      {selected && <StudentDetail student={selected} />}
    </SafeAreaView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F0F4F8",
  },

  loadingText: {
    marginTop: 12,
    color: "#64748B",
  },

  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#F0F4F8",
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#EF4444",
  },

  errorText: {
    color: "#64748B",
    marginTop: 8,
    textAlign: "center",
  },

  titleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0D1F4E",
  },

  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  addButton: {
    backgroundColor: "#0D9488",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },

  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },

  empty: {
    padding: 40,
    alignItems: "center",
  },

  emptyText: {
    fontSize: 14,
    color: "#94A3B8",
  },
});
