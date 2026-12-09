// app/(tabs)/index.tsx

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
  useRef,
  useState,
} from "react";

import StudentItem from "@/components/student-item";
import StudentDetail from "@/components/student-detail";
import SearchBar from "@/components/search-bar";

import { Student } from "@/data/students";
import { useStudents } from "@/context/students-context";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "../../services/api";
import { showAlert } from "../../services/alert";

export default function HomeScreen() {
  const [query, setQuery] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<TextInput>(null);

  const { students, isLoading, error, dispatch } = useStudents();

  useEffect(() => {
    const timer = setTimeout(() => {
      searchRef.current?.focus();
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  const debouncedQuery = useDebounce(query, 300);

  const handleSelect = useCallback((student: Student) => {
    setSelectedStudent((previous) =>
      previous?.id === student.id ? null : student
    );
  }, []);

  // Feature 3: send the debounced search term to the server.
  // Filtering is done by Express, not in this component.
  useEffect(() => {
    if (isLoading) return;

    let cancelled = false;
    setSearchLoading(true);

    api
      .get<Student[]>("/students", {
        params: { q: debouncedQuery },
      })
      .then(({ data }) => {
        if (!cancelled) {
          dispatch({ type: "LOAD", payload: data });
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          console.error("Server-side search failed:", requestError);
          showAlert("Search Error", "Could not search students. Check the server connection.");
        }
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, isLoading, dispatch]);

  // Loading state: waiting for the server.
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.loadingText}>Loading students...</Text>
      </View>
    );
  }

  // Error state: server is unreachable or crashed.
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleBar}>
        <Text style={styles.title}>Student Directory</Text>

        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/(tabs)/add-student")}
        >
          <Text style={styles.addButtonText}>+ Add</Text>
        </Pressable>
      </View>

      <SearchBar
        ref={searchRef}
        value={query}
        onChangeText={setQuery}
      />

      {searchLoading ? (
        <View style={styles.searchLoading}>
          <ActivityIndicator size="small" color="#0D9488" />
          <Text style={styles.loadingText}>Searching...</Text>
        </View>
      ) : null}

      <FlatList
        data={students}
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

      {selectedStudent ? (
        <StudentDetail
          key={selectedStudent.id}
          student={selectedStudent}
        />
      ) : null}
    </SafeAreaView>
  );
}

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
  searchLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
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
