
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

import StatBar from "@/components/stat-bar";
import { useStudents } from "@/context/students-context";

const BAR_COLOURS = [
  "#0D9488",
  "#185FA5",
  "#7C3AED",
  "#F59E0B",
  "#EF4444",
  "#059669",
];

const STUDENT_PREFIX = "@student_";
const INITIALIZED_KEY = "@students_initialized";
const LEGACY_STORAGE_KEY = "@student_directory";
const LAST_OPENED_KEY = "@last_opened";

export default function Statistics() {
  const { students, dispatch } = useStudents();

  const [lastOpened, setLastOpened] = useState<string | null>(null);

  // Read last opened timestamp
  useEffect(() => {
    const loadLastOpened = async () => {
      try {
        const value = await AsyncStorage.getItem(LAST_OPENED_KEY);
        setLastOpened(value);
      } catch (error) {
        console.error("Last opened load error:", error);
      }
    };

    loadLastOpened();
  }, []);

  // Department breakdown
  const deptStats = useMemo(() => {
    const counts: Record<string, number> = {};

    students.forEach((student) => {
      counts[student.department] =
        (counts[student.department] ?? 0) + 1;
    });

    return Object.entries(counts)
      .map(([dept, count]) => ({ dept, count }))
      .sort((a, b) => b.count - a.count);
  }, [students]);

  // Top skills ranking
  const topSkills = useMemo(() => {
    const counts: Record<string, number> = {};

    students.forEach((student) => {
      student.skills.forEach((skill) => {
        counts[skill] = (counts[skill] ?? 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [students]);

  // Clear all stored student data
  const handleClearStorage = () => {
    Alert.alert(
      "Clear All Data",
      "Are you sure you want to clear all stored student data and restore the default student list?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              const allKeys = await AsyncStorage.getAllKeys();

              const studentKeys = allKeys.filter((key) =>
                key.startsWith(STUDENT_PREFIX)
              );

              // Remove all individual student records
              if (studentKeys.length > 0) {
                await AsyncStorage.multiRemove(studentKeys);
              }

              // Remove initialization marker and legacy data
              await AsyncStorage.multiRemove([
                INITIALIZED_KEY,
                LEGACY_STORAGE_KEY,
              ]);

              // Restore default students
              dispatch({ type: "RESET" });

              Alert.alert(
                "Success",
                "Student storage cleared and default students restored!"
              );
            } catch (error) {
              console.error("Clear storage error:", error);

              Alert.alert(
                "Error",
                "Failed to clear student storage."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Total Students */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {students.length}
          </Text>

          <Text style={styles.summaryLabel}>
            Total Students
          </Text>
        </View>

        {/* Department Statistics */}
        <Text style={styles.sectionTitle}>
          By Department
        </Text>

        <View style={styles.card}>
          {deptStats.length > 0 ? (
            deptStats.map(({ dept, count }, i) => (
              <StatBar
                key={dept}
                label={dept}
                count={count}
                total={students.length}
                colour={BAR_COLOURS[i % BAR_COLOURS.length]}
              />
            ))
          ) : (
            <Text style={styles.emptyText}>
              No department data available.
            </Text>
          )}
        </View>

        {/* Top Skills */}
        <Text style={styles.sectionTitle}>
          Top Skills
        </Text>

        <View style={styles.card}>
          {topSkills.length > 0 ? (
            topSkills.map(({ skill, count }, i) => (
              <View key={skill} style={styles.skillRow}>
                <Text style={styles.rank}>
                  #{i + 1}
                </Text>

                <Text style={styles.skillName}>
                  {skill}
                </Text>

                <Text style={styles.skillCount}>
                  {count} student{count !== 1 ? "s" : ""}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>
              No skills available.
            </Text>
          )}
        </View>

        {/* Last Opened */}
        <Text style={styles.sectionTitle}>
          App Information
        </Text>

        <View style={styles.card}>
          <Text style={styles.lastOpenedLabel}>
            Last Opened
          </Text>

          <Text style={styles.lastOpenedValue}>
            {lastOpened
              ? new Date(lastOpened).toLocaleString()
              : "Not available"}
          </Text>
        </View>

        {/* Clear Storage */}
        <Pressable
          onPress={handleClearStorage}
          style={({ pressed }) => [
            styles.clearButton,
            pressed && styles.clearButtonPressed,
          ]}
        >
          <Text style={styles.clearButtonText}>
            Clear Storage
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  summaryCard: {
    backgroundColor: "#0D1F4E",
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },

  summaryNumber: {
    fontSize: 48,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  summaryLabel: {
    fontSize: 14,
    color: "#CCFBF1",
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 4,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },

  skillRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  rank: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0D9488",
    width: 32,
  },

  skillName: {
    flex: 1,
    fontSize: 14,
    color: "#334155",
  },

  skillCount: {
    fontSize: 12,
    color: "#94A3B8",
  },

  lastOpenedLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 8,
  },

  lastOpenedValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#334155",
  },

  emptyText: {
    fontSize: 13,
    color: "#94A3B8",
  },

  clearButton: {
    backgroundColor: "#DC2626",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },

  clearButtonPressed: {
    opacity: 0.75,
  },

  clearButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
});
