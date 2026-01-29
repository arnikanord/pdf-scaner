import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Image, TouchableOpacity, Text, Dimensions, ActivityIndicator, PanResponder, PanResponderInstance } from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { ArrowLeft, RotateCw, Wand2, FileCheck, Crop, Check, ScanLine, X, Loader2 } from 'lucide-react-native';
import Svg, { Polygon, Line, Circle } from 'react-native-svg';
import { analyzeDocument, detectDocumentCorners } from '../services/geminiService';
import { performPerspectiveWarp } from '../utils/imageProcessing';
import { DocumentMetadata, Point } from '../types';

interface ImageEditorProps {
  imageData: string;
  onBack: () => void;
  onComplete: (imageUri: string, metadata: DocumentMetadata) => void;
}

const DEFAULT_CORNERS: Point[] = [
  { x: 0.2, y: 0.2 }, // TL
  { x: 0.8, y: 0.2 }, // TR
  { x: 0.8, y: 0.8 }, // BR
  { x: 0.2, y: 0.8 }, // BL
];

const SCREEN_WIDTH = Dimensions.get('window').width;

export const ImageEditor: React.FC<ImageEditorProps> = ({ imageData, onBack, onComplete }) => {
  const [currentImage, setCurrentImage] = useState(imageData);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [metadata, setMetadata] = useState<DocumentMetadata>({ title: '', summary: '' });
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [mode, setMode] = useState<'view' | 'crop'>('view');
  
  // Crop State
  const [corners, setCorners] = useState<Point[]>(DEFAULT_CORNERS);
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const activeCorner = useRef<number | null>(null);

  // Reset state when input image changes
  useEffect(() => {
    setCurrentImage(imageData);
    setMetadata({ title: '', summary: '' });
    setHasAnalyzed(false);
    setCorners(DEFAULT_CORNERS);
  }, [imageData]);

  const handleAIAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeDocument(currentImage);
      setMetadata(result);
      setHasAnalyzed(true);
    } catch (e) {
      alert("Failed to analyze document.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRotate = async () => {
    try {
        const result = await manipulateAsync(
            currentImage,
            [{ rotate: 90 }],
            { compress: 1, format: SaveFormat.JPEG }
        );
        setCurrentImage(result.uri);
    } catch(e) {
        console.error(e);
    }
  };

  const handleAutoDetect = async () => {
    setIsProcessing(true);
    try {
        const points = await detectDocumentCorners(currentImage);
        if (points) setCorners(points);
        else alert("Could not detect edges");
    } catch(e) {
        console.error(e);
    } finally {
        setIsProcessing(false);
    }
  };

  const handleApplyCrop = async () => {
    setIsProcessing(true);
    try {
        const resultUri = await performPerspectiveWarp(currentImage, corners);
        setCurrentImage(resultUri);
        setMode('view');
        setCorners(DEFAULT_CORNERS);
    } catch(e) {
        alert("Crop failed");
    } finally {
        setIsProcessing(false);
    }
  };

  const handleSave = () => {
     const finalMeta = metadata.title ? metadata : { title: `Scan_${Date.now()}`, summary: '' };
     onComplete(currentImage, finalMeta);
  };

  // Pan Responder for Dragging Corners
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt, gestureState) => {
        const { locationX, locationY } = evt.nativeEvent;
        // Find closest corner within range
        const x = locationX / layout.width;
        const y = locationY / layout.height;
        
        let minDist = 0.15; // Hit slop
        let closest = -1;

        corners.forEach((p, i) => {
            const dist = Math.sqrt(Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2));
            if (dist < minDist) {
                minDist = dist;
                closest = i;
            }
        });
        activeCorner.current = closest;
      },
      onPanResponderMove: (evt, gestureState) => {
        if (activeCorner.current !== null && activeCorner.current !== -1) {
            // Calculate new position based on drag
            // Note: simple implementation using touch location
            const { locationX, locationY } = evt.nativeEvent;
            const newX = Math.min(1, Math.max(0, locationX / layout.width));
            const newY = Math.min(1, Math.max(0, locationY / layout.height));
            
            setCorners(prev => {
                const next = [...prev];
                next[activeCorner.current!] = { x: newX, y: newY };
                return next;
            });
        }
      },
      onPanResponderRelease: () => {
        activeCorner.current = null;
      }
    })
  ).current;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconButton}>
          <ArrowLeft color="white" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{mode === 'crop' ? 'Crop' : 'Edit'}</Text>
        {mode === 'crop' ? (
             <TouchableOpacity onPress={() => setMode('view')} style={styles.iconButton}>
                 <X color="#ef4444" size={24} />
             </TouchableOpacity>
        ) : <View style={{width: 40}} />}
      </View>

      {/* Main Image Area */}
      <View style={styles.imageContainer} onLayout={(e) => setLayout(e.nativeEvent.layout)}>
         <Image 
            source={{ uri: currentImage }} 
            style={styles.previewImage}
            resizeMode="contain"
         />
         
         {/* Crop Overlay */}
         {mode === 'crop' && layout.width > 0 && (
            <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers}>
                <Svg height={layout.height} width={layout.width} style={StyleSheet.absoluteFill}>
                    <Polygon
                        points={corners.map(p => `${p.x * layout.width},${p.y * layout.height}`).join(' ')}
                        fill="rgba(59, 130, 246, 0.2)"
                        stroke="#3b82f6"
                        strokeWidth="2"
                    />
                    {corners.map((p, i) => (
                        <Circle
                            key={i}
                            cx={p.x * layout.width}
                            cy={p.y * layout.height}
                            r={12}
                            fill="#3b82f6"
                            stroke="white"
                            strokeWidth={2}
                        />
                    ))}
                </Svg>
            </View>
         )}

         {isProcessing && (
            <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={{color:'white', marginTop:10}}>Processing...</Text>
            </View>
         )}
      </View>

      {/* Metadata Form */}
      {mode === 'view' && hasAnalyzed && (
        <View style={styles.metadataContainer}>
            <View style={styles.metaRow}>
                <Wand2 size={20} color="#a855f7" />
                <View style={{flex:1, marginLeft: 10}}>
                    <Text style={styles.metaTitle}>{metadata.title}</Text>
                    <Text style={styles.metaSummary}>{metadata.summary}</Text>
                </View>
            </View>
        </View>
      )}

      {/* Toolbar */}
      <View style={styles.toolbar}>
        {mode === 'view' ? (
            <>
                <TouchableOpacity onPress={() => setMode('crop')} style={styles.toolItem}>
                    <View style={styles.toolIcon}>
                        <Crop color="#9ca3af" size={24} />
                    </View>
                    <Text style={styles.toolLabel}>Crop</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleRotate} style={styles.toolItem}>
                    <View style={styles.toolIcon}>
                        <RotateCw color="#9ca3af" size={24} />
                    </View>
                    <Text style={styles.toolLabel}>Rotate</Text>
                </TouchableOpacity>

                {!hasAnalyzed && (
                    <TouchableOpacity onPress={handleAIAnalyze} disabled={isAnalyzing} style={styles.toolItem}>
                         <View style={[styles.toolIcon, { borderColor: '#a855f7', borderWidth: 1, backgroundColor: 'rgba(168, 85, 247, 0.2)' }]}>
                            {isAnalyzing ? <ActivityIndicator size="small" color="#a855f7" /> : <Wand2 color="#a855f7" size={24} />}
                         </View>
                         <Text style={[styles.toolLabel, {color: '#a855f7'}]}>Smart Name</Text>
                    </TouchableOpacity>
                )}

                <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
                    <FileCheck color="black" size={20} />
                    <Text style={styles.saveText}>Save PDF</Text>
                </TouchableOpacity>
            </>
        ) : (
            <>
                <TouchableOpacity onPress={handleAutoDetect} style={styles.toolItem}>
                    <View style={[styles.toolIcon, { borderColor: '#3b82f6', borderWidth: 1 }]}>
                        <ScanLine color="#3b82f6" size={24} />
                    </View>
                    <Text style={[styles.toolLabel, {color: '#3b82f6'}]}>Detect</Text>
                </TouchableOpacity>
                
                <Text style={{color:'#6b7280', flex:1, textAlign:'center'}}>Drag corners</Text>

                <TouchableOpacity onPress={handleApplyCrop} style={styles.saveButton}>
                    <Check color="black" size={20} />
                    <Text style={styles.saveText}>Apply</Text>
                </TouchableOpacity>
            </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 10,
    paddingHorizontal: 16,
    backgroundColor: '#111827',
  },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  iconButton: { padding: 8 },
  imageContainer: {
    flex: 1,
    backgroundColor: 'black',
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center'
  },
  previewImage: { width: '100%', height: '100%' },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 40,
    backgroundColor: '#1f2937',
  },
  toolItem: { alignItems: 'center', marginHorizontal: 8 },
  toolIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  toolLabel: { color: '#9ca3af', fontSize: 12 },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'white',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
  saveText: { color: 'black', fontWeight: 'bold', marginLeft: 8 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  metadataContainer: {
    backgroundColor: '#374151',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#4b5563',
  },
  metaRow: { flexDirection: 'row', alignItems: 'flex-start' },
  metaTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  metaSummary: { color: '#d1d5db', fontSize: 14 }
});
