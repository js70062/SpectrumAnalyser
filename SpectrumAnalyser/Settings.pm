package Plugins::SpectrumAnalyser::Settings;
use strict;
use base qw(Slim::Web::Settings);
use Slim::Utils::Prefs;

my $prefs = preferences('plugin.spectrumanalyser');

sub name { return 'PLUGIN_SPECTRUM_ANALYSER'; }
sub page { return 'plugins/SpectrumAnalyser/settings/basic.html'; }
sub prefs {
    return ($prefs, qw(theme bgMode numBars showPeaks peakSpeed mirrorMode showScope showStars vuMode showSpectrum autoHide showCover showGrid syncOffset smoothing tiltDb minDb maxDb customC1 customC2 customC3 hdArt stereoSplit showFormat fpsLimit heightColor hCol1 hCol2 hCol3 xoverCount xover1 xover2 xover3 xCol1 xCol2 xCol3 xCol4 hiResRange heightTheme));
}
1;
