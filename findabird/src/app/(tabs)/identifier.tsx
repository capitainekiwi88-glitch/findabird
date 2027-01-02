import { useCameraPermissions, CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRef } from 'react';
import { View } from 'react-native';

import { CameraScreen } from '@/components/identifier/camera-screen';
import { PermissionScreen } from '@/components/identifier/permission-screen';
import { ResultScreen } from '@/components/identifier/result-screen';
import { useCameraZoom } from '@/hooks/identifier/use-camera-zoom';
import { useIdentify } from '@/hooks/identifier/use-identify';
import { useLiveMode } from '@/hooks/identifier/use-live-mode';

// L'écran d'identficiation : caméra, galerie, résultats
export default function IdentifierScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { zoom, touchHandlers } = useCameraZoom();
  const live = useLiveMode(cameraRef);
  const identify = useIdentify(live.stop);

  async function takePhoto() {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
    if (photo) await identify.analyse(photo.uri);
  }

  async function pickFromGallery() {
    const pick = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!pick.canceled) await identify.analyse(pick.assets[0].uri);
  }

  if (!permission) return <View />;
  if (!permission.granted) return <PermissionScreen onRequest={requestPermission} />;

  if (identify.photoUri) {
    return (
      <ResultScreen
        photoUri={identify.photoUri}
        results={identify.results}
        loading={identify.loading}
        saved={identify.saved}
        correctedTo={identify.correctedTo}
        onReset={identify.reset}
        onSave={identify.save}
        onCorrect={identify.correct}
      />
    );
  }

  return (
    <CameraScreen
      cameraRef={cameraRef}
      zoom={zoom}
      touchHandlers={touchHandlers}
      live={live.live}
      liveText={live.liveText}
      onToggleLive={live.toggle}
      onTakePhoto={takePhoto}
      onPickGallery={pickFromGallery}
    />
  );
}
