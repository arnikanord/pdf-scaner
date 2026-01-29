import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Share2, Home, ArrowLeft, CheckCircle } from 'lucide-react-native';
import * as Sharing from 'expo-sharing';
import { generatePDF } from '../services/pdfService';
import { DocumentMetadata } from '../types';

interface ShareScreenProps {
  imageData: string;
  metadata: DocumentMetadata;
  onHome: () => void;
  onBack: () => void;
}

export const ShareScreen: React.FC<ShareScreenProps> = ({ imageData, metadata, onHome, onBack }) => {
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);

  useEffect(() => {
    const createPDF = async () => {
      try {
        const uri = await generatePDF(imageData, metadata.title || 'document');
        setPdfUri(uri);
      } catch (e) {
        Alert.alert("Error", "Could not generate PDF");
      } finally {
        setIsGenerating(false);
      }
    };
    createPDF();
  }, [imageData, metadata]);

  const handleShare = async () => {
    if (!pdfUri) return;
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert("Error", "Sharing is not available on this device");
      return;
    }
    await Sharing.shareAsync(pdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: metadata.title
    });
  };

  if (isGenerating) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Generating PDF...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconButton}>
          <ArrowLeft color="#374151" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share Document</Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Success Card */}
        <View style={styles.card}>
            <View style={styles.successIcon}>
                <CheckCircle color="#16a34a" size={32} />
            </View>
            <Text style={styles.cardTitle}>PDF Ready!</Text>
            <Text style={styles.cardSubtitle}>{metadata.title}</Text>
        </View>

        <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
            <Share2 color="white" size={24} />
            <Text style={styles.buttonText}>Share PDF</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
            Tap share to send via WhatsApp, Email, Telegram, or Save to Files.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity onPress={onHome} style={styles.homeButton}>
            <Home color="#4b5563" size={20} />
            <Text style={styles.homeText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white' },
  loadingText: { marginTop: 16, color: '#6b7280' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1f2937' },
  iconButton: { padding: 8 },
  content: { padding: 24, alignItems: 'center' },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dcfce7',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#1f2937', marginBottom: 4 },
  cardSubtitle: { color: '#6b7280' },
  shareButton: {
    flexDirection: 'row',
    backgroundColor: '#2563eb',
    width: '100%',
    padding: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 12 },
  hint: { color: '#9ca3af', textAlign: 'center', paddingHorizontal: 20 },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: '#e5e7eb', backgroundColor: 'white' },
  homeButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 12 },
  homeText: { color: '#4b5563', fontWeight: '600', marginLeft: 8 },
});
