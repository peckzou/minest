import SwiftUI

private enum SplashPalette {
    static let background = Color("LaunchBackground")
    static let surface = color(0x1c2938)
    static let active = color(0x385066)
    static let accent = color(0xaee5ff)
    static let muted = color(0xc3d0df)

    private static func color(_ rgb: UInt32) -> Color {
        Color(.sRGB, red: Double((rgb >> 16) & 0xff) / 255,
              green: Double((rgb >> 8) & 0xff) / 255, blue: Double(rgb & 0xff) / 255)
    }
}

public struct MinestAppIconSplashView: View {
    let onFinished: () -> Void
    
    // Animation States
    @State private var isCubeVisible = false
    @State private var isFloating = false
    @State private var glintOffset: CGFloat = -180
    @State private var rippleScale1: CGFloat = 0.72
    @State private var rippleOpacity1: Double = 0.0
    @State private var rippleScale2: CGFloat = 0.72
    @State private var rippleOpacity2: Double = 0.0
    @State private var textTracking: CGFloat = 2
    @State private var textOpacity: Double = 0
    @State private var subtitleOpacity: Double = 0
    @State private var badgeOpacity: Double = 0
    @State private var ambientGlowPulse = false
    @State private var isDismissing = false
    
    public init(onFinished: @escaping () -> Void = {}) {
        self.onFinished = onFinished
    }
    
    public var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    SplashPalette.surface,
                    SplashPalette.background
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()
            
            RadialGradient(
                colors: [
                    SplashPalette.active.opacity(ambientGlowPulse ? 0.82 : 0.60),
                    SplashPalette.accent.opacity(0.09),
                    Color.clear
                ],
                center: .center,
                startRadius: 24,
                endRadius: 310
            )
            .scaleEffect(ambientGlowPulse ? 1.15 : 0.92)
            .animation(.easeInOut(duration: 2.4).repeatForever(autoreverses: true), value: ambientGlowPulse)
            .ignoresSafeArea()
            
            VStack(spacing: 28) {
                Spacer()
                
                // Floating Sonic Ripple Icon Assembly
                ZStack {
                    // Dynamic Studio Shadow
                    Ellipse()
                        .fill(SplashPalette.background.opacity(isFloating ? 0.14 : 0.26))
                        .frame(width: isFloating ? 116 : 142, height: isFloating ? 20 : 28)
                        .blur(radius: isFloating ? 14 : 8)
                        .offset(y: 102)
                        .animation(.easeInOut(duration: 1.9).repeatForever(autoreverses: true), value: isFloating)
                    
                    // Expanding Acoustic Water-Wave Ring 1
                    Circle()
                        .stroke(
                            LinearGradient(
                                colors: [
                                    SplashPalette.accent.opacity(0.65),
                                    Color.white.opacity(0.9),
                                    SplashPalette.accent.opacity(0.4)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            ),
                            lineWidth: 2.2
                        )
                        .frame(width: 164, height: 164)
                        .scaleEffect(rippleScale1)
                        .opacity(rippleOpacity1)
                    
                    // Expanding Acoustic Water-Wave Ring 2
                    Circle()
                        .stroke(
                            LinearGradient(
                                colors: [
                                    SplashPalette.accent.opacity(0.35),
                                    Color.white.opacity(0.85),
                                    SplashPalette.accent.opacity(0.55)
                                ],
                                startPoint: .leading,
                                endPoint: .trailing
                            ),
                            lineWidth: 1.8
                        )
                        .frame(width: 164, height: 164)
                        .scaleEffect(rippleScale2)
                        .opacity(rippleOpacity2)
                    
                    // Main App Icon with Liquid Glass Specular Glint
                    ZStack {
                        Image("SplashIcon")
                            .resizable()
                            .aspectRatio(contentMode: .fit)
                            .frame(width: 156, height: 156)
                            .clipShape(RoundedRectangle(cornerRadius: 35, style: .continuous))
                            .overlay(
                                RoundedRectangle(cornerRadius: 35, style: .continuous)
                                    .stroke(
                                        LinearGradient(
                                            colors: [
                                                SplashPalette.muted.opacity(0.35),
                                                SplashPalette.accent.opacity(0.65),
                                                Color.white.opacity(0.85),
                                                SplashPalette.active.opacity(0.65)
                                            ],
                                            startPoint: .topLeading,
                                            endPoint: .bottomTrailing
                                        ),
                                        lineWidth: 1.6
                                    )
                            )
                            .shadow(color: SplashPalette.accent.opacity(0.12), radius: 24, x: -4, y: 10)
                            .shadow(color: SplashPalette.background.opacity(0.42), radius: 18, x: 0, y: 10)
                        
                        // Diagonal Liquid Glass Specular Sweep
                        Rectangle()
                            .fill(
                                LinearGradient(
                                    colors: [
                                        Color.white.opacity(0.0),
                                        Color.white.opacity(0.22),
                                        Color.white.opacity(0.82),
                                        Color.white.opacity(0.22),
                                        Color.clear
                                    ],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )
                            )
                            .frame(width: 60, height: 280)
                            .rotationEffect(.degrees(28))
                            .offset(x: glintOffset)
                            .blendMode(.screen)
                            .clipShape(RoundedRectangle(cornerRadius: 35, style: .continuous))
                    }
                    .scaleEffect(isCubeVisible ? 1.0 : 0.68)
                    .offset(y: isFloating ? -8 : 6)
                    .animation(.easeInOut(duration: 1.9).repeatForever(autoreverses: true), value: isFloating)
                }
                .frame(height: 190)
                
                // Typography Section
                VStack(spacing: 8) {
                    Text("minest")
                        .font(.system(size: 30, weight: .heavy, design: .default))
                        .tracking(textTracking)
                        .foregroundStyle(Color.white)
                        .shadow(color: SplashPalette.accent.opacity(0.20), radius: 1, x: -1.5, y: 0)
                        .opacity(textOpacity)
                    
                    Text("SONIC LIQUID GLASS · DAY FLOW")
                        .font(.system(size: 10, weight: .bold, design: .monospaced))
                        .tracking(2.6)
                        .foregroundColor(SplashPalette.muted)
                        .opacity(subtitleOpacity)
                    
                    // Liquid Pill Status Badge
                    HStack(spacing: 6) {
                        Circle()
                            .fill(SplashPalette.accent)
                            .frame(width: 6, height: 6)
                            .shadow(color: SplashPalette.accent, radius: 4)
                        
                        Text("LIQUID GLASS & SONIC RIPPLE READY")
                            .font(.system(size: 10, weight: .semibold, design: .rounded))
                            .foregroundColor(Color.white)
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 6)
                    .background(
                        Capsule()
                            .fill(SplashPalette.active)
                            .overlay(
                                Capsule()
                                    .stroke(SplashPalette.accent.opacity(0.35), lineWidth: 1)
                            )
                    )
                    .opacity(badgeOpacity)
                    .padding(.top, 6)
                }
                
                Spacer()
                
                // Footer Engine Tag
                Text("POWERED BY MINEST LIQUID ENGINE")
                    .font(.system(size: 9, weight: .medium, design: .monospaced))
                    .foregroundColor(SplashPalette.muted.opacity(0.82))
                    .tracking(1.6)
                    .padding(.bottom, 24)
            }
            .scaleEffect(isDismissing ? 1.08 : 1.0)
            .opacity(isDismissing ? 0.0 : 1.0)
        }
        .onAppear {
            startAnimationSequence()
        }
    }
    
    private func startAnimationSequence() {
        ambientGlowPulse = true
        
        // 1. Entrance Spring Pop
        withAnimation(.spring(response: 0.65, dampingFraction: 0.68, blendDuration: 0)) {
            isCubeVisible = true
        }
        
        // 2. Start Levitation Floating
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
            isFloating = true
        }
        
        // 3. Specular Liquid Glass Glint Sweep
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            withAnimation(.easeInOut(duration: 0.85)) {
                glintOffset = 180
            }
        }
        
        // 4. Sonic Ripple Wave 1 + Haptic
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) {
            rippleOpacity1 = 0.85
            withAnimation(.easeOut(duration: 0.85)) {
                rippleScale1 = 1.48
                rippleOpacity1 = 0.0
            }
            NativeSoundAndHaptics.shared.playChecklistTick(isDone: true)
        }
        
        // 5. Sonic Ripple Wave 2 + Haptic
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.72) {
            rippleOpacity2 = 0.75
            withAnimation(.easeOut(duration: 0.85)) {
                rippleScale2 = 1.56
                rippleOpacity2 = 0.0
            }
            NativeSoundAndHaptics.shared.playChecklistTick(isDone: true)
        }
        
        // 6. Typography Staggered Reveal
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.38) {
            withAnimation(.easeOut(duration: 0.55)) {
                textOpacity = 1.0
                textTracking = -0.5
            }
        }
        
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.65) {
            withAnimation(.easeOut(duration: 0.45)) {
                subtitleOpacity = 1.0
            }
        }
        
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.90) {
            withAnimation(.spring(response: 0.45, dampingFraction: 0.7)) {
                badgeOpacity = 1.0
            }
        }
    }
}
