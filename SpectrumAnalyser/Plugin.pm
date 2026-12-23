package Plugins::SpectrumAnalyser::Plugin;

use strict;
use base qw(Slim::Plugin::Base);
use Slim::Utils::Log;
use Slim::Utils::Misc;
use Slim::Utils::Prefs;
use Slim::Web::Pages;
use Slim::Web::HTTP;
use Slim::Networking::Async::HTTP;
use JSON::XS::VersionOneAndTwo;
use Plugins::SpectrumAnalyser::Settings;

my $prefs = preferences('plugin.spectrumanalyser');

$prefs->init({
    theme        => 'cyan_purple',
    bgMode       => 'charcoal',
    numBars      => '64',
    showPeaks    => 1,
    peakSpeed    => 'medium',
    mirrorMode   => 0,
    stereoSplit  => 'off',
    showScope    => 0,
    showStars    => 0,
    vuMode       => 'off',
    showSpectrum => 1,
    autoHide     => 0,
    showCover    => 1,
    showGrid     => 1,
    syncOffset   => '0.30',
    smoothing    => '0.08',
    tiltDb       => '3.5',
    minDb        => '-85',
    maxDb        => '-12',
    customC1     => '#ff007f',
    customC2     => '#7928ca',
    customC3     => '#00dfd8',
    hdArt        => 1,
});

sub getDisplayName { return 'PLUGIN_SPECTRUM_ANALYSER'; }

sub initPlugin {
    my $class = shift;
    $class->SUPER::initPlugin(@_);
    Plugins::SpectrumAnalyser::Settings->new();
    Slim::Web::Pages->addPageLinks('plugins', { 'PLUGIN_SPECTRUM_ANALYSER' => 'plugins/SpectrumAnalyser/index.html' });
    Slim::Web::Pages->addPageFunction('plugins/SpectrumAnalyser/index.html', \&handleWebIndex);
    Slim::Web::Pages->addPageFunction('plugins/SpectrumAnalyser/save_prefs.json', \&handleSavePrefs);
    Slim::Web::Pages->addPageFunction('plugins/SpectrumAnalyser/save_presets.json', \&handleSavePresets);
    Slim::Web::Pages->addPageFunction('plugins/SpectrumAnalyser/save_default.json', \&handleSaveDefault);
    Slim::Web::Pages->addPageFunction('plugins/SpectrumAnalyser/status.json', \&handleStatus);
    Slim::Web::Pages->addRawFunction('plugins/SpectrumAnalyser/stream', \&handleAudioStream);
}

sub resolveClient {
    my ($client, $playerId) = @_;
    return $client if $client;
    if ($playerId) {
        $playerId =~ s/%25/%/gi;
        $playerId =~ s/%3A/:/gi;
        my $c = Slim::Player::Client::getClient($playerId);
        return $c if $c;
    }
    for my $c (Slim::Player::Client::clients()) { return $c if $c->isPlaying(); }
    my @all = Slim::Player::Client::clients();
    return shift(@all);
}

sub handleWebIndex {
    my ($client, $params) = @_;
    $client = resolveClient($client, $params->{player});
    $params->{player} = $client->id if $client;
    return Slim::Web::HTTP::filltemplatefile('plugins/SpectrumAnalyser/index.html', $params);
}

sub handleSavePresets {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    $prefs->set('userPresets', $params->{data}) if defined $params->{data};
    $response->header('Content-Type' => 'application/json');
    my $raw = $prefs->get('userPresets') || '{}';
    my $json = encode_json({ ok => 1, userPresets => decode_json($raw) });
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub handleSaveDefault {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    my %snap;
    for my $k (qw(theme bgMode numBars peakSpeed vuMode syncOffset smoothing tiltDb minDb maxDb customC1 customC2 customC3 stereoSplit)) {
        $snap{$k} = $prefs->get($k) if defined $prefs->get($k);
    }
    for my $b (qw(showPeaks mirrorMode showScope showStars showSpectrum autoHide showCover showGrid hdArt)) {
        $snap{$b} = $prefs->get($b) ? 1 : 0;
    }
    $prefs->set('userDefault', encode_json(\%snap));
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json({ ok => 1, userDefault => \%snap });
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub handleSavePrefs {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    for my $k (qw(theme bgMode numBars peakSpeed vuMode syncOffset smoothing tiltDb minDb maxDb customC1 customC2 customC3 stereoSplit)) {
        $prefs->set($k, $params->{$k}) if defined $params->{$k};
    }
    for my $b (qw(showPeaks mirrorMode showScope showStars showSpectrum autoHide showCover showGrid hdArt)) {
        $prefs->set($b, $params->{$b} ? 1 : 0) if defined $params->{$b};
    }
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json({ ok => 1 });
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub getTrackFormat {
    my $t = shift;
    return '' unless $t;
    my @p;
    eval {
        my $ct = uc(Slim::Music::Info::contentType($t) || $t->content_type || '');
        $ct =~ s/^AUDIO\///; $ct = 'FLAC' if $ct eq 'FLC'; $ct = 'ALAC' if $ct eq 'ALC';
        push @p, $ct if $ct;
        my $sr = $t->samplerate || Slim::Music::Info::getSampleRate($t->url);
        my $ss = $t->samplesize || Slim::Music::Info::getSampleSize($t->url);
        if ($sr) {
            my $k = ($sr % 1000 == 0) ? ($sr / 1000) . ' kHz' : sprintf('%.1f kHz', $sr / 1000);
            push @p, ($ss ? "$k / ${ss}-bit" : $k);
        }
        my $br = $t->prettyBitRate || $t->bitrate || '';
        if ($br && (!$ss || $ct =~ /MP3|AAC|OGG|OPUS|WMA/)) {
            $br = int($br / 1000) . ' kbps' if $br =~ /^[0-9]+$/ && $br > 2000;
            push @p, $br;
        }
    };
    return join(' | ', @p);
}

sub handleStatus {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    $client = resolveClient($client, $params->{player});
    my $cfg = {
        theme => $prefs->get('theme') || 'cyan_purple', bgMode => $prefs->get('bgMode') || 'charcoal',
        numBars => int($prefs->get('numBars') || 64), peakSpeed => $prefs->get('peakSpeed') || 'medium',
        vuMode => $prefs->get('vuMode') || 'off', syncOffset => ($prefs->get('syncOffset') // 0.30) + 0,
        smoothing => ($prefs->get('smoothing') // 0.08) + 0, tiltDb => ($prefs->get('tiltDb') // 0) + 0,
        minDb => ($prefs->get('minDb') // -85) + 0, maxDb => ($prefs->get('maxDb') // -12) + 0,
        customC1 => $prefs->get('customC1') || '#ff007f', customC2 => $prefs->get('customC2') || '#7928ca',
        customC3 => $prefs->get('customC3') || '#00dfd8', hdArt => ($prefs->get('hdArt') // 1) ? 1 : 0,
        showPeaks => $prefs->get('showPeaks') ? 1 : 0, mirrorMode => $prefs->get('mirrorMode') ? 1 : 0,
        stereoSplit => $prefs->get('stereoSplit') || 'off', showScope => $prefs->get('showScope') ? 1 : 0,
        showStars => $prefs->get('showStars') ? 1 : 0, showSpectrum => ($prefs->get('showSpectrum') // 1) ? 1 : 0,
        autoHide => $prefs->get('autoHide') ? 1 : 0, showCover => $prefs->get('showCover') ? 1 : 0,
        showGrid => $prefs->get('showGrid') ? 1 : 0, showFormat => ($prefs->get('showFormat') // 1) ? 1 : 0,
        fpsLimit => int($prefs->get('fpsLimit') || 0), heightColor => int($prefs->get('heightColor') || 0),
        hCol1 => $prefs->get('hCol1') || '#1db954', hCol2 => $prefs->get('hCol2') || '#f59e0b', hCol3 => $prefs->get('hCol3') || '#ef4444',
        xoverCount => int($prefs->get('xoverCount') || 0), xover1 => int($prefs->get('xover1') || 80),
        xover2 => int($prefs->get('xover2') || 2500), xover3 => int($prefs->get('xover3') || 8000),
        xCol1 => $prefs->get('xCol1') || '#00dfd8', xCol2 => $prefs->get('xCol2') || '#1db954',
        xCol3 => $prefs->get('xCol3') || '#7928ca', xCol4 => $prefs->get('xCol4') || '#ff007f',
        userDefault => ($prefs->get('userDefault') ? decode_json($prefs->get('userDefault')) : undef),
        userPresets => ($prefs->get('userPresets') ? decode_json($prefs->get('userPresets')) : {}),
    };
    my $data = { playing => 0, player => $client ? $client->id : '', config => $cfg };
    if ($client && $client->playingSong() && $client->isPlaying()) {
        my $t = $client->playingSong()->track();
        my $fmt = '';
        eval {
            my @p; my $ct = uc($t->content_type || ''); $ct =~ s/^AUDIO\///; $ct = 'FLAC' if $ct eq 'FLC'; push @p, $ct if $ct;
            my ($sr, $ss, $br) = ($t->samplerate, $t->samplesize, $t->bitrate);
            if ($sr) { my $k = ($sr % 1000 == 0) ? ($sr/1000).' kHz' : sprintf('%.1f kHz', $sr/1000); push @p, ($ss ? "$k / ${ss}-bit" : $k); }
            if ($br && (!$ss || $ct =~ /MP3|AAC|OGG|OPUS/)) { my $kb = $br > 2000 ? int($br/1000) : int($br); push @p, "${kb} kbps" if $kb > 0; }
            $fmt = join(' | ', @p);
        };
        $data = {
            playing => 1, player => $client->id, id => $t->id, format => getTrackFormat($t), format => getTrackFormat($t), 
            title => $t->title || 'Unknown Title', format => getTrackFormat($t), artist => $t->artistName || 'Unknown Artist', album => (eval { $t->album->title } || ''),
            coverid => (eval { $t->coverid } || ''), position => Slim::Player::Source::songTime($client) || 0, duration => $t->secs || 0,
            streamable => ($t->url =~ m{^(?:file|tmp)://}i || ($t->url =~ m{^https?://}i && $t->url !~ m{\.m3u8(?:\?|$)}i) ? 1 : 0),
            isLive => ($t->url =~ m{^https?://}i && !($t->secs) ? 1 : 0),
            nextId => (eval { my $i = Slim::Player::Source::playingSongIndex($client); my $nt = Slim::Player::Playlist::song($client, $i + 1); $nt = Slim::Schema->objectForUrl($nt) if ($nt && !ref($nt)); $nt ? $nt->id : ''; } || ''),
            config => $cfg,
        };
    }
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json($data);
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub handleAudioStream {
    my ($httpClient, $response) = @_;
    my $uri = $response->request->uri;
    my ($playerId) = $uri =~ /player=([^&]+)/;
    $playerId =~ s/%3A/:/gi if $playerId;
    my $client = resolveClient(undef, $playerId);
    my ($tid) = $uri =~ /track_id=(-?[0-9]+)/;
    my $t = ($tid && $tid > 0) ? eval { Slim::Schema->resultset('Track')->find($tid) } : undef;
    if (!$t && $client && $client->playingSong()) {
        my $cur = $client->playingSong()->track();
        $t = $cur if ($cur && (!$tid || "$tid" eq ($cur->id . "")));
        if (!$t) {
            my $idx = Slim::Player::Source::playingSongIndex($client);
            my $nxt = Slim::Player::Playlist::song($client, $idx + 1);
            $nxt = Slim::Schema->objectForUrl($nxt) if ($nxt && !ref($nxt));
            $t = $nxt if ($nxt && (!$tid || "$tid" eq ($nxt->id . "")));
        }
    }
    if ($t) {
        my $u = $t->url;
        if ($u =~ m{^(?:file|tmp)://}i) {
            $u =~ s|^tmp://|file://|i;
            my $fp = Slim::Utils::Misc::pathFromFileURL($u);
            if ($fp && -e $fp) {
                Slim::Web::HTTP::sendStreamingFile($httpClient, $response, $t->content_type, $fp);
                return;
            }
        } elsif ($u =~ m{^https?://}i) {
            my $http = Slim::Networking::Async::HTTP->new;
            $http->send_request({
                request   => HTTP::Request->new(GET => $u),
                onHeaders => sub {
                    my $ares = shift;
                    my $ct = $ares->header('Content-Type') || $t->content_type || 'audio/mpeg';
                    $response->code(200);
                    $response->header('Content-Type' => $ct);
                    $response->header('Cache-Control' => 'no-cache');
                    $httpClient->send_response($response);
                },
                onBody    => sub {
                    my ($ares, $chunk) = @_;
                    if ($httpClient && $httpClient->connected) {
                        syswrite($httpClient, $chunk) if length($chunk);
                    } else {
                        $http->disconnect;
                    }
                },
                onFinish  => sub { $httpClient->close if ($httpClient && $httpClient->connected); },
                onError   => sub { $httpClient->close if ($httpClient && $httpClient->connected); },
            });
            return;
        }
    }
    $response->code(415);
    $response->header('Content-Type' => 'text/plain');
    $response->header('Content-Length' => 18);
    $httpClient->send_response($response, \"Unsupported Stream");
}

sub handleSaveDefault {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    my %snap;
    for my $k (qw(theme bgMode numBars peakSpeed vuMode syncOffset smoothing tiltDb minDb maxDb customC1 customC2 customC3 stereoSplit)) {
        $snap{$k} = $prefs->get($k) if defined $prefs->get($k);
    }
    for my $b (qw(showPeaks mirrorMode showScope showStars showSpectrum autoHide showCover showGrid hdArt)) {
        $snap{$b} = $prefs->get($b) ? 1 : 0;
    }
    $prefs->set('userDefault', encode_json(\%snap));
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json({ ok => 1, userDefault => \%snap });
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub handleSavePrefs {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    for my $k (qw(theme bgMode numBars peakSpeed vuMode syncOffset smoothing tiltDb minDb maxDb customC1 customC2 customC3 stereoSplit)) {
        $prefs->set($k, $params->{$k}) if defined $params->{$k};
    }
    for my $b (qw(showPeaks mirrorMode showScope showStars showSpectrum autoHide showCover showGrid hdArt)) {
        $prefs->set($b, $params->{$b} ? 1 : 0) if defined $params->{$b};
    }
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json({ ok => 1 });
    $callback->($client, $params, \$json, $httpClient, $response);
}

sub handleStatus {
    my ($client, $params, $callback, $httpClient, $response) = @_;
    $client = resolveClient($client, $params->{player});
    my $cfg = {
        theme        => $prefs->get('theme')      || 'cyan_purple',
        bgMode       => $prefs->get('bgMode')     || 'charcoal',
        numBars      => int($prefs->get('numBars') || 64),
        peakSpeed    => $prefs->get('peakSpeed')  || 'medium',
        vuMode       => $prefs->get('vuMode')     || 'off',
        syncOffset   => ($prefs->get('syncOffset') // 0.30) + 0,
        smoothing    => ($prefs->get('smoothing')  // 0.08) + 0,
        tiltDb       => ($prefs->get('tiltDb')     // 1.0)  + 0,
        minDb        => ($prefs->get('minDb')      // -85)  + 0,
        maxDb        => ($prefs->get('maxDb')      // -12)  + 0,
        customC1     => $prefs->get('customC1')   || '#ff007f',
        customC2     => $prefs->get('customC2')   || '#7928ca',
        customC3     => $prefs->get('customC3')   || '#00dfd8',
        hdArt        => ($prefs->get('hdArt') // 1) ? 1 : 0,
        showPeaks    => $prefs->get('showPeaks')    ? 1 : 0,
        mirrorMode   => $prefs->get('mirrorMode')   ? 1 : 0,
        stereoSplit  => $prefs->get('stereoSplit')  || 'off',
        showScope    => $prefs->get('showScope')    ? 1 : 0,
        showStars    => $prefs->get('showStars')    ? 1 : 0,
        showSpectrum => ($prefs->get('showSpectrum') // 1) ? 1 : 0,
        autoHide     => $prefs->get('autoHide')     ? 1 : 0,
        showCover    => $prefs->get('showCover')    ? 1 : 0,
        showGrid     => $prefs->get('showGrid')     ? 1 : 0,
        hiResRange => $prefs->get('hiResRange') ? 1 : 0, heightTheme => $prefs->get('heightTheme') || 'rainbow', userDefault  => ($prefs->get('userDefault') ? decode_json($prefs->get('userDefault')) : undef),
        userPresets  => ($prefs->get('userPresets') ? decode_json($prefs->get('userPresets')) : {}),
    };
    my $data = { playing => 0, player => $client ? $client->id : '', config => $cfg };
    if ($client && $client->playingSong() && $client->isPlaying()) {
        my $t = $client->playingSong()->track();
        $data = {
            playing => 1, player => $client->id, id => $t->id,
            title => $t->title || 'Unknown Title', format => getTrackFormat($t), artist => $t->artistName || 'Unknown Artist', album => (eval { $t->album->title } || ''),
            coverid => (eval { $t->coverid } || ''),
            position => Slim::Player::Source::songTime($client) || 0,
            duration => $t->secs || 0,
            streamable => ($t->url =~ m{^(?:file|tmp)://}i || ($t->url =~ m{^https?://}i && $t->url !~ m{\.m3u8(?:\?|$)}i) ? 1 : 0),
            isLive => ($t->url =~ m{^https?://}i && !($t->secs) ? 1 : 0), nextId => (eval {
                my $idx = Slim::Player::Source::playingSongIndex($client);
                my $nt = Slim::Player::Playlist::song($client, $idx + 1);
                $nt = Slim::Schema->objectForUrl($nt) if ($nt && !ref($nt));
                $nt ? $nt->id : '';
            } || ''), config => $cfg,
        };
    }
    $response->header('Content-Type' => 'application/json');
    my $json = encode_json($data);
    $callback->($client, $params, \$json, $httpClient, $response);
}



sub handleAudioStream {
    my ($httpClient, $response) = @_;
    my $uri = $response->request->uri;
    my ($playerId) = $uri =~ /player=([^&]+)/;
    $playerId =~ s/%3A/:/gi if $playerId;
    my $client = resolveClient(undef, $playerId);
    my ($tid) = $uri =~ /track_id=(-?[0-9]+)/;
    my $t = ($tid && $tid > 0) ? eval { Slim::Schema->resultset('Track')->find($tid) } : undef;
    if (!$t && $client && $client->playingSong()) {
        my $cur = $client->playingSong()->track();
        $t = $cur if ($cur && (!$tid || "$tid" eq ($cur->id . "")));
        if (!$t) {
            my $idx = Slim::Player::Source::playingSongIndex($client);
            my $nxt = Slim::Player::Playlist::song($client, $idx + 1);
            $nxt = Slim::Schema->objectForUrl($nxt) if ($nxt && !ref($nxt));
            $t = $nxt if ($nxt && (!$tid || "$tid" eq ($nxt->id . "")));
        }
    }
    if ($t) {
        my $u = $t->url;
        $u =~ s|^tmp://|file://|i;
        my $fp = Slim::Utils::Misc::pathFromFileURL($u);
        if ($fp && -e $fp) {
            Slim::Web::HTTP::sendStreamingFile($httpClient, $response, $t->content_type, $fp);
            return;
        }
    }
    $response->code(404);
    $response->header('Content-Type' => 'text/plain');
    $response->header('Content-Length' => 9);
    $httpClient->send_response($response, \"Not Found");
}

1;
