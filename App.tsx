import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, StatusBar } from 'react-native';
import { Camera, FileText } from 'lucide-react-native';
import { CameraCapture } from './components/CameraCapture';
import { ImageEditor } from './components/ImageEditor';
import { ShareScreen } from './components/ShareScreen';
import { AppScreen, DocumentMetadata } from './types';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(AppScreen.HOME);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<DocumentMetadata>({ title: '', summary: '' });

  const handleCapture = (imageData: string) => {
    setCapturedImage(imageData);
    setCurrentScreen(AppScreen.EDITOR);
  };

  const handleEditorComplete = (processedImage: string, meta: DocumentMetadata) => {
    setCapturedImage(processedImage);
    setMetadata(meta);
    setCurrentScreen(AppScreen.SHARE);
  };

  const handleReset = () => {
    setCapturedImage(null);
    setMetadata({ title: '', summary: '' });
    setCurrentScreen(AppScreen.HOME);
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case AppScreen.HOME:
        return (
          <View style={styles.homeContainer}>
            <View style={styles.hero}>
              <View style={styles.logoContainer}>
                <FileText size={64} color="white" />
              </View>
              <Text style={styles.title}>DocuSnap AI</Text>
              <Text style={styles.subtitle}>
                Scan documents, use AI to name them, and share PDF instantly.
              </Text>
            </View>

            <View style={styles.actionContainer}>
              <TouchableOpacity 
                onPress={() => setCurrentScreen(AppScreen.CAMERA)}
                style={styles.scanButton}
              >
                <Camera size={28} color="white" />
                <Text style={styles.buttonText}>Start Scan</Text>
              </TouchableOpacity>
              
              <Text style={styles.footerText}>Powered by Gemini 2.5 Flash</Text>
            </View>
          </View>
        );
      
      case AppScreen.CAMERA:
        return (
          <CameraCapture 
            onCapture={handleCapture}
            onCancel={() => setCurrentScreen(AppScreen.HOME)}
          />
        );

      case AppScreen.EDITOR:
        return capturedImage ? (
          <ImageEditor 
            imageData={capturedImage}
            onBack={() => setCurrentScreen(AppScreen.CAMERA)}
            onComplete={handleEditorComplete}
          />
        ) : null;

      case AppScreen.SHARE:
        return capturedImage ? (
          <ShareScreen 
            imageData={capturedImage}
            metadata={metadata}
            onHome={handleReset}
            onBack={() => setCurrentScreen(AppScreen.EDITOR)}
          />
        ) : null;
        
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {renderScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  homeContainer: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  logoContainer: {
    backgroundColor: '#2563eb',
    padding: 24,
    borderRadius: 24,
    transform: [{ rotate: '3deg' }],
    marginBottom: 32,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 24,
  },
  actionContainer: {
    backgroundColor: 'white',
    padding: 32,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: 'black',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  scanButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    borderRadius: 16,
    shadowColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  footerText: {
    marginTop: 24,
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 12,
  },
});
