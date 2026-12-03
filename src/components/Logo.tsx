import { SteeringWheel } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

/** Logo provisório (volante + "ValeApena"); trocar pelo arquivo oficial quando chegar. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="ValeApena">
      <SteeringWheel size={size * 1.25} color={colors.primary} strokeWidth={2.6} />
      <Text style={[styles.text, { fontSize: size, lineHeight: size * 1.35 }]}>
        Vale<Text style={{ color: colors.primary }}>Apena</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontFamily: fonts.boldItalic, color: colors.text },
});
