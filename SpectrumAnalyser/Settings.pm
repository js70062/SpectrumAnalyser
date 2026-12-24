package Plugins::SpectrumAnalyser::Settings;
use strict;
use base qw(Slim::Web::Settings);
use Slim::Utils::Prefs;

my $prefs = preferences('plugin.spectrumanalyser');

sub name { return 'PLUGIN_SPECTRUM_ANALYSER'; }
sub page { return 'plugins/SpectrumAnalyser/settings/basic.html'; }
sub prefs {
    return ($prefs, qw(theme bgMode numBars showSpectrum showPeaks peakSpeed showCover showGrid syncOffset smoothing tiltDb minDb maxDb));
}
# Unticked checkboxes are not submitted, so store them as 0.
sub handler {
    my ($class, $client, $params, @rest) = @_;
    if ($params->{saveSettings}) {
        $params->{"pref_$_"} ||= 0 for qw(showSpectrum showPeaks showCover showGrid);
    }
    return $class->SUPER::handler($client, $params, @rest);
}

1;
