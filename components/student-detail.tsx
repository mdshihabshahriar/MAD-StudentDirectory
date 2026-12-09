// components/student-detail.tsx

import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { api } from "../services/api";
import { showAlert } from "../services/alert";

interface StudentDetailProps {
  student: Student;
}

export default function StudentDetail({ student }: StudentDetailProps) {
  const { dispatch } = useStudents();

  // Keep the latest server version of the selected student in this card.
  const [currentStudent, setCurrentStudent] = useState<Student>(student);
  const [isFetching, setIsFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Edit Bio state
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(student.bio);
  const [isSaving, setIsSaving] = useState(false);

  // Feature 1: fetch fresh student data whenever this detail card opens.
  useEffect(() => {
    let cancelled = false;

    setIsFetching(true);
    setFetchError(null);
    setCurrentStudent(student);
    setBio(student.bio);

    api
      .get<Student>(`/students/${student.id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setCurrentStudent(data);
        setBio(data.bio);
        dispatch({ type: "UPDATE_STUDENT", payload: data });
      })
      .catch((error) => {
        if (cancelled) return;
        const message =
          error?.response?.data?.error ?? "Could not load student details.";
        setFetchError(message);
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [student.id, dispatch]);

  // Feature 2: save only the edited bio using PATCH.
  const handleSaveBio = async () => {
    if (!bio.trim()) {
      showAlert("Validation", "Bio cannot be empty.");
      return;
    }

    setIsSaving(true);
    try {
      const { data } = await api.patch<Student>(
        `/students/${currentStudent.id}`,
        { bio: bio.trim() }
      );

      setCurrentStudent(data);
      setBio(data.bio);
      dispatch({ type: "UPDATE_STUDENT", payload: data });
      setIsEditing(false);
    } catch (error: any) {
      showAlert(
        "Error",
        error?.response?.data?.error ?? "Could not update bio. Is the server running?"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const removeStudent = async () => {
    try {
      await api.delete(`/students/${currentStudent.id}`);
      dispatch({ type: "REMOVE_STUDENT", payload: currentStudent.id });
    } catch {
      showAlert("Error", "Could not remove student. Is the server running?");
    }
  };

  const handleRemove = () => {
    const message = `Remove ${currentStudent.name} from the directory?`;

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        removeStudent();
      }
      return;
    }

    Alert.alert("Remove Student", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: removeStudent },
    ]);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.name}>{currentStudent.name}</Text>
      <Text style={styles.department}>{currentStudent.department}</Text>
      <Text style={styles.idBadge}>ID: {currentStudent.studentId}</Text>

      <View style={styles.divider} />

      <Text style={styles.sectionLabel}>About</Text>

      {isFetching ? (
        <View style={styles.inlineLoading}>
          <ActivityIndicator size="small" color="#0D9488" />
          <Text style={styles.mutedText}>Refreshing student details...</Text>
        </View>
      ) : (
        <>
          {fetchError ? (
            <Text style={styles.errorText}>{fetchError}</Text>
          ) : null}

          {isEditing ? (
            <>
              <TextInput
                style={styles.bioInput}
                value={bio}
                onChangeText={setBio}
                placeholder="Write a short bio..."
                multiline
                textAlignVertical="top"
              />
              <View style={styles.editActions}>
                <Pressable
                  style={styles.saveButton}
                  onPress={handleSaveBio}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveText}>Save Bio</Text>
                  )}
                </Pressable>

                <Pressable
                  style={styles.cancelButton}
                  onPress={() => {
                    setBio(currentStudent.bio);
                    setIsEditing(false);
                  }}
                  disabled={isSaving}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.bio}>{currentStudent.bio}</Text>
              <Pressable
                style={styles.editButton}
                onPress={() => {
                  setBio(currentStudent.bio);
                  setIsEditing(true);
                }}
              >
                <Text style={styles.editText}>Edit Bio</Text>
              </Pressable>
            </>
          )}
        </>
      )}

      <Text style={styles.sectionLabel}>Skills</Text>
      <View style={styles.skillsRow}>
        {currentStudent.skills.map((skill, index) => (
          <View key={`${skill}-${index}`} style={styles.skillBadge}>
            <Text style={styles.skillText}>{skill}</Text>
          </View>
        ))}
      </View>

      <Pressable style={styles.removeButton} onPress={handleRemove}>
        <Text style={styles.removeText}>Remove from Directory</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: 12,
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0D1F4E",
    marginBottom: 2,
  },
  department: {
    fontSize: 13,
    color: "#0D9488",
    marginBottom: 6,
  },
  idBadge: {
    fontSize: 11,
    color: "#0D9488",
    backgroundColor: "#E1F5EE",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 14,
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  bio: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 20,
    marginBottom: 10,
  },
  bioInput: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 10,
    color: "#334155",
    marginBottom: 10,
  },
  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  mutedText: {
    color: "#64748B",
    fontSize: 12,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 12,
    marginBottom: 8,
  },
  editButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#E0F2FE",
    marginBottom: 16,
  },
  editText: {
    color: "#0369A1",
    fontSize: 12,
    fontWeight: "700",
  },
  editActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  saveButton: {
    backgroundColor: "#0D9488",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 90,
    alignItems: "center",
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelText: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "600",
  },
  skillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  skillBadge: {
    backgroundColor: "#EFF6FF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  skillText: {
    fontSize: 12,
    color: "#1D4ED8",
    fontWeight: "500",
  },
  removeButton: {
    marginTop: 16,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  removeText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "600",
  },
});
